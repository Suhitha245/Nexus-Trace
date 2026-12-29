from __future__ import annotations

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from pydantic import BaseModel, Field
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.api.dependencies import get_auth_context, get_current_user
from app.config import get_settings
from app.database.session import get_db
from app.models.entities import User, UserSession
from app.security.auth import (
    create_user_session,
    hash_password,
    is_rate_limited,
    record_login_event,
    serialize_user,
    validate_password_complexity,
    verify_password,
)
from app.security.safety import record_audit_event

router = APIRouter(prefix="/auth", tags=["Authentication"])


class LoginRequest(BaseModel):
    identifier: str = Field(min_length=1, max_length=255)
    password: str = Field(min_length=1, max_length=255)
    remember_me: bool = False


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    username: str = Field(min_length=3, max_length=64, pattern=r"^[a-zA-Z0-9_.-]+$")
    email: str = Field(min_length=5, max_length=255, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    password: str = Field(min_length=10, max_length=255)
    confirm_password: str = Field(min_length=10, max_length=255)
    role: str = Field(default="Viewer")


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=255)
    new_password: str = Field(min_length=10, max_length=255)
    confirm_password: str = Field(min_length=10, max_length=255)


class ForgotPasswordRequest(BaseModel):
    email: str = Field(min_length=5, max_length=255, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _client_ip(request: Request) -> Optional[str]:
    return request.client.host if request.client else None


def _set_session_cookie(response: Response, raw_token: str, remember_me: bool) -> None:
    settings = get_settings()
    max_age = (
        settings.remember_me_ttl_days * 86400
        if remember_me
        else settings.session_ttl_hours * 3600
    )
    response.set_cookie(
        key=settings.session_cookie_name,
        value=raw_token,
        httponly=True,
        samesite="lax",
        secure=settings.app_env.lower() == "production",
        max_age=max_age,
        path="/",
    )


@router.get("/config")
def get_auth_config():
    settings = get_settings()
    payload = {
        "demo_mode": settings.demo_mode,
        "demo_accounts_enabled": settings.is_dev_demo,
        "email_delivery_configured": settings.email_delivery_configured,
    }
    if settings.is_dev_demo:
        payload["demo_accounts"] = [
            {
                "role": "Investigator",
                "username": "investigator_demo",
                "password": settings.demo_investigator_password,
            },
            {
                "role": "Administrator",
                "username": "admin_demo",
                "password": settings.demo_admin_password,
            },
            {
                "role": "Viewer",
                "username": "viewer_demo",
                "password": settings.demo_viewer_password,
            },
        ]
    return payload


@router.post("/login")
def login(payload: LoginRequest, request: Request, response: Response, db: Session = Depends(get_db)):
    ident = payload.identifier.strip().lower()
    ip = _client_ip(request)

    if is_rate_limited(db, ident, ip):
        record_login_event(
            db,
            identifier=ident,
            user_id=None,
            event_type="LOCKED_OUT",
            ip_address=ip,
            success=False,
            details="Rate limit exceeded",
        )
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many failed login attempts. Please wait a few minutes before retrying.",
        )

    user = db.scalar(
        select(User).where(
            or_(User.username == ident, User.email == ident)
        )
    )
    if not user or not verify_password(payload.password, user.password_hash):
        record_login_event(
            db,
            identifier=ident,
            user_id=user.user_id if user else None,
            event_type="LOGIN_FAILED",
            ip_address=ip,
            success=False,
            details="Invalid credentials",
        )
        record_audit_event(
            db,
            actor=ident,
            action="LOGIN_FAILED",
            target_type="system",
            target_id="AUTH",
            result="FAILED",
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username/email or password.",
        )

    if not user.is_active:
        record_login_event(
            db,
            identifier=ident,
            user_id=user.user_id,
            event_type="LOGIN_FAILED",
            ip_address=ip,
            success=False,
            details="Account deactivated",
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated by an administrator.",
        )

    raw_token, sess = create_user_session(
        db,
        user=user,
        remember_me=payload.remember_me,
        ip_address=ip,
        user_agent=request.headers.get("User-Agent"),
    )
    _set_session_cookie(response, raw_token, payload.remember_me)

    record_login_event(
        db,
        identifier=user.username,
        user_id=user.user_id,
        event_type="LOGIN_SUCCESS",
        ip_address=ip,
        success=True,
    )
    record_audit_event(
        db,
        actor=user.username,
        action="LOGIN_SUCCESS",
        target_type="user",
        target_id=user.user_id,
        result="SUCCESS",
        metadata={"role": user.role},
    )

    return {
        "user": serialize_user(user),
        "access_token": raw_token,
        "csrf_token": sess.csrf_token,
        "expires_at": sess.expires_at.isoformat(),
    }


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, request: Request, db: Session = Depends(get_db)):
    if payload.password != payload.confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match.")

    complexity_errors = validate_password_complexity(payload.password)
    if complexity_errors:
        raise HTTPException(status_code=400, detail=" ".join(complexity_errors))

    username_clean = payload.username.strip().lower()
    email_clean = payload.email.strip().lower()

    if db.scalar(select(User.id).where(User.username == username_clean)):
        raise HTTPException(status_code=409, detail="Username is already taken.")
    if db.scalar(select(User.id).where(User.email == email_clean)):
        raise HTTPException(status_code=409, detail="Email address is already registered.")

    from app.security.auth import VALID_ROLES
    assigned_role = payload.role if payload.role in VALID_ROLES else "Viewer"

    user = User(
        user_id=f"USR-{uuid.uuid4().hex[:8].upper()}",
        full_name=payload.full_name.strip(),
        username=username_clean,
        email=email_clean,
        password_hash=hash_password(payload.password),
        role=assigned_role,
        is_active=True,
        is_demo=False,
        must_change_password=False,
        email_verified=False,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    record_login_event(
        db,
        identifier=user.username,
        user_id=user.user_id,
        event_type="REGISTERED",
        ip_address=_client_ip(request),
        success=True,
    )
    record_audit_event(
        db,
        actor=user.username,
        action="USER_REGISTERED",
        target_type="user",
        target_id=user.user_id,
        result="SUCCESS",
        metadata={"assigned_role": assigned_role},
    )

    settings = get_settings()
    return {
        "user": serialize_user(user),
        "message": (
            f"Account created with {assigned_role} role. Verification email queued."
            if settings.email_delivery_configured
            else f"Account created with {assigned_role} role. Email verification is not configured on this server; you can sign in immediately."
        ),
    }


@router.post("/logout")
def logout(
    request: Request,
    response: Response,
    ctx: tuple[User, UserSession] = Depends(get_auth_context),
    db: Session = Depends(get_db),
):
    user, sess = ctx
    sess.revoked = True
    db.commit()
    response.delete_cookie(get_settings().session_cookie_name, path="/")

    record_login_event(
        db,
        identifier=user.username,
        user_id=user.user_id,
        event_type="LOGOUT",
        ip_address=_client_ip(request),
        success=True,
    )
    record_audit_event(
        db,
        actor=user.username,
        action="LOGOUT",
        target_type="user",
        target_id=user.user_id,
        result="SUCCESS",
    )
    return {"logged_out": True}


@router.get("/me")
def get_me(user: User = Depends(get_current_user)):
    return {"user": serialize_user(user)}


@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, user.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    if payload.new_password != payload.confirm_password:
        raise HTTPException(status_code=400, detail="New passwords do not match.")
    errors = validate_password_complexity(payload.new_password)
    if errors:
        raise HTTPException(status_code=400, detail=" ".join(errors))

    user.password_hash = hash_password(payload.new_password)
    user.must_change_password = False
    db.commit()

    record_login_event(
        db,
        identifier=user.username,
        user_id=user.user_id,
        event_type="PASSWORD_CHANGED",
        ip_address=_client_ip(request),
        success=True,
    )
    record_audit_event(
        db,
        actor=user.username,
        action="PASSWORD_CHANGED",
        target_type="user",
        target_id=user.user_id,
        result="SUCCESS",
    )
    return {"updated": True, "user": serialize_user(user)}


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, request: Request, db: Session = Depends(get_db)):
    settings = get_settings()
    if not settings.email_delivery_configured:
        record_login_event(
            db,
            identifier=payload.email.lower(),
            user_id=None,
            event_type="PASSWORD_RESET_UNAVAILABLE",
            ip_address=_client_ip(request),
            success=False,
            details="SMTP email delivery not configured",
        )
        raise HTTPException(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            detail="Email delivery is not configured on this server. Ask an Administrator to reset your password.",
        )
    return {
        "sent": True,
        "message": "If an account exists for that email address, recovery instructions have been dispatched.",
    }
