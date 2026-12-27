from __future__ import annotations

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from app.api.dependencies import require_role
from app.config import get_settings
from app.database.session import get_db
from app.models.entities import AuditLog, LoginAudit, User, UserSession
from app.security.auth import (
    VALID_ROLES,
    hash_password,
    serialize_user,
    validate_password_complexity,
)
from app.security.safety import record_audit_event

router = APIRouter(
    prefix="/admin",
    tags=["Administration"],
    dependencies=[Depends(require_role("Administrator"))],
)


class AdminCreateUserRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    username: str = Field(min_length=3, max_length=64, pattern=r"^[a-zA-Z0-9_.-]+$")
    email: str = Field(min_length=5, max_length=255, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    password: str = Field(min_length=10, max_length=255)
    role: str = Field(default="Viewer")
    is_active: bool = True


class AdminUpdateUserRequest(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    email: Optional[str] = Field(default=None, min_length=5, max_length=255, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    role: Optional[str] = None
    is_active: Optional[bool] = None


class AdminResetPasswordRequest(BaseModel):
    new_password: str = Field(min_length=10, max_length=255)
    must_change_password: bool = True


def _active_admin_count(db: Session, exclude_user_id: str | None = None) -> int:
    stmt = select(func.count(User.id)).where(
        User.role == "Administrator",
        User.is_active.is_(True),
    )
    if exclude_user_id:
        stmt = stmt.where(User.user_id != exclude_user_id)
    return db.scalar(stmt) or 0


@router.get("/users")
def list_users(
    search: Optional[str] = None,
    role: Optional[str] = None,
    status_filter: Optional[str] = Query(default=None, alias="status"),
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = select(User)
    if role and role != "ALL":
        stmt = stmt.where(User.role == role)
    if status_filter == "active":
        stmt = stmt.where(User.is_active.is_(True))
    elif status_filter == "inactive":
        stmt = stmt.where(User.is_active.is_(False))

    rows = list(db.scalars(stmt.order_by(desc(User.created_at), User.username.asc())))
    if search:
        q = search.strip().lower()
        rows = [
            u
            for u in rows
            if q in u.full_name.lower() or q in u.username.lower() or q in u.email.lower()
        ]
    total = len(rows)
    sliced = rows[(page - 1) * page_size : page * page_size]
    return {
        "items": [serialize_user(u) for u in sliced],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.post("/users", status_code=status.HTTP_201_CREATED)
def create_user(
    payload: AdminCreateUserRequest,
    admin: User = Depends(require_role("Administrator")),
    db: Session = Depends(get_db),
):
    if payload.role not in VALID_ROLES:
        raise HTTPException(status_code=400, detail=f"Invalid role. Must be one of {VALID_ROLES}.")
    errors = validate_password_complexity(payload.password)
    if errors:
        raise HTTPException(status_code=400, detail=" ".join(errors))

    uname = payload.username.strip().lower()
    email = payload.email.strip().lower()
    if db.scalar(select(User.id).where(User.username == uname)):
        raise HTTPException(status_code=409, detail="Username already exists.")
    if db.scalar(select(User.id).where(User.email == email)):
        raise HTTPException(status_code=409, detail="Email already registered.")

    user = User(
        user_id=f"USR-{uuid.uuid4().hex[:8].upper()}",
        full_name=payload.full_name.strip(),
        username=uname,
        email=email,
        password_hash=hash_password(payload.password),
        role=payload.role,
        is_active=payload.is_active,
        is_demo=False,
        must_change_password=True,
        email_verified=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    record_audit_event(
        db,
        actor=admin.username,
        action="ADMIN_CREATE_USER",
        target_type="user",
        target_id=user.user_id,
        result="SUCCESS",
        metadata={"username": user.username, "role": user.role},
    )
    return {"user": serialize_user(user)}


@router.patch("/users/{user_id}")
def update_user(
    user_id: str,
    payload: AdminUpdateUserRequest,
    admin: User = Depends(require_role("Administrator")),
    db: Session = Depends(get_db),
):
    user = db.scalar(select(User).where(User.user_id == user_id))
    if not user:
        raise HTTPException(status_code=404, detail=f"User {user_id} not found.")

    if payload.role is not None and payload.role not in VALID_ROLES:
        raise HTTPException(status_code=400, detail=f"Invalid role. Must be one of {VALID_ROLES}.")

    # Last active administrator protection
    demoting_admin = (
        user.role == "Administrator"
        and user.is_active
        and payload.role is not None
        and payload.role != "Administrator"
    )
    deactivating_admin = (
        user.role == "Administrator"
        and user.is_active
        and payload.is_active is False
    )
    if (demoting_admin or deactivating_admin) and _active_admin_count(db, exclude_user_id=user.user_id) == 0:
        raise HTTPException(
            status_code=400,
            detail="Cannot demote or deactivate the last active Administrator account.",
        )

    changes: dict[str, object] = {}
    if payload.full_name is not None:
        user.full_name = payload.full_name.strip()
        changes["full_name"] = user.full_name
    if payload.email is not None:
        new_email = payload.email.strip().lower()
        existing = db.scalar(select(User).where(User.email == new_email, User.user_id != user.user_id))
        if existing:
            raise HTTPException(status_code=409, detail="Email is already used by another account.")
        user.email = new_email
        changes["email"] = new_email
    if payload.role is not None and payload.role != user.role:
        old_role = user.role
        user.role = payload.role
        changes["role_change"] = f"{old_role} -> {payload.role}"
        record_audit_event(
            db,
            actor=admin.username,
            action="ROLE_CHANGED",
            target_type="user",
            target_id=user.user_id,
            result="SUCCESS",
            metadata={"username": user.username, "old_role": old_role, "new_role": payload.role},
        )
    if payload.is_active is not None and payload.is_active != user.is_active:
        user.is_active = payload.is_active
        changes["is_active"] = payload.is_active
        if not payload.is_active:
            for s in db.scalars(select(UserSession).where(UserSession.user_id == user.user_id, UserSession.revoked.is_(False))):
                s.revoked = True
        record_audit_event(
            db,
            actor=admin.username,
            action="ACCOUNT_ACTIVATED" if payload.is_active else "ACCOUNT_DEACTIVATED",
            target_type="user",
            target_id=user.user_id,
            result="SUCCESS",
            metadata={"username": user.username},
        )

    db.commit()
    db.refresh(user)
    if changes and "role_change" not in changes and "is_active" not in changes:
        record_audit_event(
            db,
            actor=admin.username,
            action="ADMIN_UPDATE_USER",
            target_type="user",
            target_id=user.user_id,
            result="SUCCESS",
            metadata=changes,
        )
    return {"user": serialize_user(user)}


@router.post("/users/{user_id}/reset-password")
def admin_reset_password(
    user_id: str,
    payload: AdminResetPasswordRequest,
    admin: User = Depends(require_role("Administrator")),
    db: Session = Depends(get_db),
):
    user = db.scalar(select(User).where(User.user_id == user_id))
    if not user:
        raise HTTPException(status_code=404, detail=f"User {user_id} not found.")
    errors = validate_password_complexity(payload.new_password)
    if errors:
        raise HTTPException(status_code=400, detail=" ".join(errors))

    user.password_hash = hash_password(payload.new_password)
    user.must_change_password = payload.must_change_password
    for s in db.scalars(select(UserSession).where(UserSession.user_id == user.user_id, UserSession.revoked.is_(False))):
        s.revoked = True
    db.commit()

    record_audit_event(
        db,
        actor=admin.username,
        action="ADMIN_PASSWORD_RESET",
        target_type="user",
        target_id=user.user_id,
        result="SUCCESS",
        metadata={"username": user.username},
    )
    return {"reset": True, "user_id": user.user_id}


@router.get("/users/{user_id}/activity")
def get_user_activity(user_id: str, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.user_id == user_id))
    if not user:
        raise HTTPException(status_code=404, detail=f"User {user_id} not found.")
    login_rows = list(
        db.scalars(
            select(LoginAudit)
            .where((LoginAudit.user_id == user_id) | (LoginAudit.identifier == user.username))
            .order_by(desc(LoginAudit.timestamp))
            .limit(25)
        )
    )
    audit_rows = list(
        db.scalars(
            select(AuditLog)
            .where((AuditLog.actor == user.username) | (AuditLog.target_id == user_id))
            .order_by(desc(AuditLog.timestamp))
            .limit(25)
        )
    )
    return {
        "user": serialize_user(user),
        "login_events": [
            {
                "id": r.id,
                "event_type": r.event_type,
                "success": r.success,
                "ip_address": r.ip_address,
                "details": r.details,
                "timestamp": r.timestamp.isoformat(),
            }
            for r in login_rows
        ],
        "audit_events": [
            {
                "event_id": f"AUD-{r.id:05d}",
                "action": r.action,
                "target": f"{r.target_type}:{r.target_id}",
                "result": r.result,
                "timestamp": r.timestamp.isoformat(),
            }
            for r in audit_rows
        ],
    }


@router.get("/login-audits")
def list_login_audits(
    page: int = Query(1, ge=1),
    page_size: int = Query(30, ge=1, le=100),
    db: Session = Depends(get_db),
):
    rows = list(db.scalars(select(LoginAudit).order_by(desc(LoginAudit.timestamp), desc(LoginAudit.id))))
    total = len(rows)
    sliced = rows[(page - 1) * page_size : page * page_size]
    return {
        "items": [
            {
                "id": r.id,
                "event_id": f"LOG-{r.id:05d}",
                "identifier": r.identifier,
                "user_id": r.user_id,
                "event_type": r.event_type,
                "ip_address": r.ip_address,
                "success": r.success,
                "details": r.details,
                "timestamp": r.timestamp.isoformat(),
            }
            for r in sliced
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/settings")
def get_admin_settings():
    settings = get_settings()
    return {
        "app_name": settings.app_name,
        "app_env": settings.app_env,
        "demo_mode": settings.demo_mode,
        "read_only_enforced": True,
        "gemini_configured": settings.gemini_configured,
        "gemini_model": settings.gemini_model,
        "email_delivery_configured": settings.email_delivery_configured,
        "session_ttl_hours": settings.session_ttl_hours,
        "remember_me_ttl_days": settings.remember_me_ttl_days,
        "login_rate_limit_attempts": settings.login_rate_limit_attempts,
        "login_rate_limit_window_seconds": settings.login_rate_limit_window_seconds,
    }
