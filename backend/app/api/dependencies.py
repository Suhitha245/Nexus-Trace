from __future__ import annotations

import hmac
from typing import Callable

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database.session import get_db
from app.models.entities import User, UserSession
from app.security.auth import resolve_session
from app.security.safety import record_audit_event

STATE_CHANGING_METHODS = {"POST", "PUT", "PATCH", "DELETE"}


def get_auth_context(
    request: Request,
    db: Session = Depends(get_db),
) -> tuple[User, UserSession]:
    settings = get_settings()
    auth_header = request.headers.get("Authorization", "")
    cookie_token = request.cookies.get(settings.session_cookie_name)

    used_cookie = False
    raw_token = ""
    if auth_header.startswith("Bearer "):
        raw_token = auth_header[7:].strip()
    elif cookie_token:
        raw_token = cookie_token
        used_cookie = True

    if not raw_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )

    resolved = resolve_session(db, raw_token)
    if not resolved:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired or invalid. Please sign in again.",
        )

    user, sess = resolved

    # CSRF check when authenticating via HTTP-only cookie on mutating requests
    if used_cookie and request.method in STATE_CHANGING_METHODS:
        csrf_header = request.headers.get("X-CSRF-Token", "")
        if not csrf_header or not hmac.compare_digest(csrf_header, sess.csrf_token):
            record_audit_event(
                db,
                actor=user.username,
                action="CSRF_VALIDATION_FAILED",
                target_type="system",
                target_id=request.url.path,
                result="DENIED",
            )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="CSRF token missing or invalid.",
            )

    return user, sess


def get_current_user(ctx: tuple[User, UserSession] = Depends(get_auth_context)) -> User:
    return ctx[0]


def require_role(*allowed_roles: str) -> Callable[[User], User]:
    def _checker(
        request: Request,
        user: User = Depends(get_current_user),
        db: Session = Depends(get_db),
    ) -> User:
        if user.role not in allowed_roles:
            record_audit_event(
                db,
                actor=user.username,
                action="UNAUTHORIZED_ACCESS_ATTEMPT",
                target_type="system",
                target_id=request.url.path,
                result="DENIED",
                metadata={"role": user.role, "required_roles": list(allowed_roles)},
            )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{user.role}' is not permitted to perform this operation.",
            )
        return user

    return _checker
