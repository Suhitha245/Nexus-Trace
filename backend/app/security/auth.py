from __future__ import annotations

import base64
import hashlib
import hmac
import re
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models.entities import LoginAudit, User, UserSession
from app.security.safety import compute_sha256_bytes, record_audit_event

VALID_ROLES = ("Administrator", "Investigator", "Viewer")
SCRYPT_N = 2**14
SCRYPT_R = 8
SCRYPT_P = 1


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _to_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def validate_password_complexity(password: str) -> list[str]:
    errors: list[str] = []
    if len(password) < 10:
        errors.append("Password must be at least 10 characters long.")
    if not re.search(r"[A-Z]", password):
        errors.append("Password must include at least one uppercase letter.")
    if not re.search(r"[a-z]", password):
        errors.append("Password must include at least one lowercase letter.")
    if not re.search(r"\d", password):
        errors.append("Password must include at least one digit.")
    if not re.search(r"[^A-Za-z0-9]", password):
        errors.append("Password must include at least one special character.")
    return errors


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    derived = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=SCRYPT_N,
        r=SCRYPT_R,
        p=SCRYPT_P,
        dklen=32,
    )
    salt_b64 = base64.b64encode(salt).decode("ascii")
    hash_b64 = base64.b64encode(derived).decode("ascii")
    return f"scrypt${SCRYPT_N}${SCRYPT_R}${SCRYPT_P}${salt_b64}${hash_b64}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        alg, n_s, r_s, p_s, salt_b64, hash_b64 = stored_hash.split("$", 5)
        if alg != "scrypt":
            return False
        salt = base64.b64decode(salt_b64.encode("ascii"))
        expected = base64.b64decode(hash_b64.encode("ascii"))
        derived = hashlib.scrypt(
            password.encode("utf-8"),
            salt=salt,
            n=int(n_s),
            r=int(r_s),
            p=int(p_s),
            dklen=len(expected),
        )
        return hmac.compare_digest(derived, expected)
    except Exception:
        return False


def hash_token(raw_token: str) -> str:
    return compute_sha256_bytes(raw_token.encode("utf-8"))


def serialize_user(user: User) -> dict:
    return {
        "user_id": user.user_id,
        "full_name": user.full_name,
        "username": user.username,
        "email": user.email,
        "role": user.role,
        "is_active": user.is_active,
        "is_demo": user.is_demo,
        "must_change_password": user.must_change_password,
        "email_verified": user.email_verified,
        "last_login": user.last_login.isoformat() if user.last_login else None,
        "created_at": user.created_at.isoformat() if user.created_at else None,
    }


def record_login_event(
    db: Session,
    *,
    identifier: str,
    user_id: Optional[str],
    event_type: str,
    ip_address: Optional[str],
    success: bool,
    details: Optional[str] = None,
) -> None:
    db.add(
        LoginAudit(
            identifier=identifier,
            user_id=user_id,
            event_type=event_type,
            ip_address=ip_address,
            success=success,
            details=details,
        )
    )
    db.commit()


def is_rate_limited(db: Session, identifier: str, ip_address: Optional[str]) -> bool:
    settings = get_settings()
    window_start = utcnow() - timedelta(seconds=settings.login_rate_limit_window_seconds)
    recent_failures = db.scalar(
        select(func.count(LoginAudit.id)).where(
            LoginAudit.event_type == "LOGIN_FAILED",
            LoginAudit.timestamp >= window_start,
            LoginAudit.identifier == identifier.lower(),
        )
    ) or 0
    if recent_failures >= settings.login_rate_limit_attempts:
        return True
    if ip_address:
        ip_failures = db.scalar(
            select(func.count(LoginAudit.id)).where(
                LoginAudit.event_type == "LOGIN_FAILED",
                LoginAudit.timestamp >= window_start,
                LoginAudit.ip_address == ip_address,
            )
        ) or 0
        if ip_failures >= settings.login_rate_limit_attempts * 2:
            return True
    return False


def create_user_session(
    db: Session,
    *,
    user: User,
    remember_me: bool,
    ip_address: Optional[str],
    user_agent: Optional[str],
) -> tuple[str, UserSession]:
    settings = get_settings()
    raw_token = secrets.token_urlsafe(36)
    csrf_token = secrets.token_urlsafe(24)
    ttl = (
        timedelta(days=settings.remember_me_ttl_days)
        if remember_me
        else timedelta(hours=settings.session_ttl_hours)
    )
    now = utcnow()
    sess = UserSession(
        session_id=f"SES-{uuid.uuid4().hex[:12].upper()}",
        user_id=user.user_id,
        token_hash=hash_token(raw_token),
        csrf_token=csrf_token,
        remember_me=remember_me,
        expires_at=now + ttl,
        revoked=False,
        ip_address=ip_address,
        user_agent=(user_agent or "")[:250],
    )
    user.last_login = now
    db.add(sess)
    db.commit()
    db.refresh(sess)
    return raw_token, sess


def resolve_session(db: Session, raw_token: str) -> tuple[User, UserSession] | None:
    if not raw_token:
        return None
    tok_hash = hash_token(raw_token)
    sess = db.scalar(
        select(UserSession).where(
            UserSession.token_hash == tok_hash,
            UserSession.revoked.is_(False),
        )
    )
    if not sess:
        return None
    if _to_utc(sess.expires_at) <= utcnow():
        sess.revoked = True
        db.commit()
        return None
    user = db.scalar(select(User).where(User.user_id == sess.user_id))
    if not user or not user.is_active:
        return None
    return user, sess


def seed_demo_users(db: Session) -> None:
    """
    Seed development-only demo accounts ONLY when APP_ENV=development and DEMO_MODE=true.
    Never runs in production.
    """
    settings = get_settings()
    if not settings.is_dev_demo:
        return

    demo_accounts = [
        {
            "user_id": "USR-DEMO-INV",
            "full_name": "Demo Investigator",
            "username": "investigator_demo",
            "email": "investigator.demo@nexus-trace.local",
            "password": settings.demo_investigator_password,
            "role": "Investigator",
        },
        {
            "user_id": "USR-DEMO-ADM",
            "full_name": "Demo Administrator",
            "username": "admin_demo",
            "email": "admin.demo@nexus-trace.local",
            "password": settings.demo_admin_password,
            "role": "Administrator",
        },
        {
            "user_id": "USR-DEMO-VWR",
            "full_name": "Demo Viewer",
            "username": "viewer_demo",
            "email": "viewer.demo@nexus-trace.local",
            "password": settings.demo_viewer_password,
            "role": "Viewer",
        },
    ]

    created_any = False
    for acc in demo_accounts:
        exists = db.scalar(select(User).where(User.username == acc["username"]))
        if not exists:
            db.add(
                User(
                    user_id=acc["user_id"],
                    full_name=acc["full_name"],
                    username=acc["username"],
                    email=acc["email"],
                    password_hash=hash_password(acc["password"]),
                    role=acc["role"],
                    is_active=True,
                    is_demo=True,
                    must_change_password=False,
                    email_verified=True,
                )
            )
            created_any = True
    if created_any:
        db.commit()
        record_audit_event(
            db,
            actor="system-bootstrap",
            action="SEED_DEMO_ACCOUNTS",
            target_type="system",
            target_id="AUTH",
            result="SUCCESS",
            metadata={"accounts": [a["username"] for a in demo_accounts]},
        )
