from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.api.dependencies import require_role
from app.database.session import get_db
from app.engines.copilot_engine import SUGGESTION_CARDS, answer_copilot_question
from app.models.entities import (
    CopilotConversation,
    CopilotFeedback,
    CopilotMessage,
    Incident,
    User,
)
from app.security.safety import record_audit_event

router = APIRouter(
    prefix="/copilot",
    tags=["NEXUS Copilot"],
    dependencies=[Depends(require_role("Investigator", "Administrator"))],
)

MAX_ATTACHMENT_BYTES = 256 * 1024  # 256 KB safe limit
ALLOWED_ATTACHMENT_EXTS = {".log", ".txt", ".json", ".csv"}


class ChatContext(BaseModel):
    include_evidence: bool = True
    include_timeline: bool = True
    include_hypotheses: bool = True


class CopilotChatRequest(BaseModel):
    conversation_id: Optional[str] = None
    incident_id: Optional[str] = None
    message: str = Field(min_length=1, max_length=4000)
    context: ChatContext = Field(default_factory=ChatContext)


class CreateConversationRequest(BaseModel):
    incident_id: Optional[str] = None
    title: Optional[str] = "New Investigation Chat"


class UpdateConversationRequest(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    incident_id: Optional[str] = None


class FeedbackRequest(BaseModel):
    message_id: str
    rating: str = Field(pattern="^(helpful|not_helpful)$")
    comment: Optional[str] = Field(default=None, max_length=1000)


def _serialize_conversation(c: CopilotConversation, msg_count: int = 0) -> dict:
    return {
        "id": c.id,
        "user_id": c.user_id,
        "incident_id": c.incident_id,
        "title": c.title,
        "message_count": msg_count,
        "created_at": c.created_at.isoformat(),
        "updated_at": c.updated_at.isoformat(),
    }


def _serialize_message(m: CopilotMessage) -> dict:
    return {
        "id": m.id,
        "conversation_id": m.conversation_id,
        "sender": m.sender,
        "message": m.message,
        "response_status": m.response_status,
        "metadata": m.metadata_json or {},
        "created_at": m.created_at.isoformat(),
    }


def _ensure_conversation(
    db: Session,
    *,
    conversation_id: Optional[str],
    incident_id: Optional[str],
    first_message: str,
) -> CopilotConversation:
    if conversation_id:
        conv = db.scalar(select(CopilotConversation).where(CopilotConversation.id == conversation_id))
        if conv:
            if incident_id is not None and conv.incident_id != incident_id:
                conv.incident_id = incident_id or None
            conv.updated_at = datetime.now(timezone.utc)
            db.commit()
            return conv

    conv_id = f"CONV-{uuid.uuid4().hex[:10].upper()}"
    title_src = first_message.strip().replace("\n", " ")
    title = (title_src[:52] + "...") if len(title_src) > 55 else title_src
    conv = CopilotConversation(
        id=conv_id,
        user_id="investigator",
        incident_id=incident_id or None,
        title=title or "New Investigation Chat",
    )
    db.add(conv)
    db.commit()
    db.refresh(conv)
    return conv


def _run_chat_turn(
    db: Session,
    *,
    conversation_id: Optional[str],
    incident_id: Optional[str],
    message: str,
    context_flags: dict[str, bool],
    attachment: Optional[dict[str, str]] = None,
) -> dict:
    if incident_id:
        exists = db.scalar(select(Incident.id).where(Incident.incident_id == incident_id))
        if not exists:
            raise HTTPException(status_code=404, detail=f"Incident {incident_id} not found.")

    conv = _ensure_conversation(
        db,
        conversation_id=conversation_id,
        incident_id=incident_id,
        first_message=message,
    )

    prior_rows = list(
        db.scalars(
            select(CopilotMessage)
            .where(CopilotMessage.conversation_id == conv.id)
            .order_by(CopilotMessage.created_at.asc())
        )
    )
    history = [{"sender": r.sender, "message": r.message} for r in prior_rows[-8:]]

    user_msg_id = f"MSG-{uuid.uuid4().hex[:10].upper()}"
    user_meta = {"attachment_filename": attachment["filename"]} if attachment else {}
    user_msg = CopilotMessage(
        id=user_msg_id,
        conversation_id=conv.id,
        sender="user",
        message=message,
        response_status="sent",
        metadata_json=user_meta,
    )
    db.add(user_msg)
    db.commit()

    result = answer_copilot_question(
        db,
        message=message,
        incident_id=conv.incident_id,
        context_flags=context_flags,
        history=history,
        attachment=attachment,
    )

    ai_msg_id = f"MSG-{uuid.uuid4().hex[:10].upper()}"
    ai_meta = {
        "evidence_references": result["evidence_references"],
        "hypotheses": result["hypotheses"],
        "timeline_summary": result["timeline_summary"],
        "agents_used": result["agents_used"],
        "reasoning_mode": result["reasoning_mode"],
        "confidence": result["confidence"],
        "follow_up_questions": result["follow_up_questions"],
    }
    ai_msg = CopilotMessage(
        id=ai_msg_id,
        conversation_id=conv.id,
        sender="assistant",
        message=result["answer"],
        response_status="completed",
        metadata_json=ai_meta,
    )
    conv.updated_at = datetime.now(timezone.utc)
    db.add(ai_msg)
    db.commit()

    record_audit_event(
        db,
        actor="investigator",
        action="COPILOT_QUERY",
        target_type="incident" if conv.incident_id else "system",
        target_id=conv.incident_id or conv.id,
        result="SUCCESS",
        metadata={
            "conversation_id": conv.id,
            "reasoning_mode": result["reasoning_mode"],
            "evidence_cited": len(result["evidence_references"]),
        },
    )

    return {
        "conversation_id": conv.id,
        "conversation_title": conv.title,
        "incident_id": conv.incident_id,
        "message_id": ai_msg_id,
        "user_message_id": user_msg_id,
        "answer": result["answer"],
        "evidence_references": result["evidence_references"],
        "hypotheses": result["hypotheses"],
        "timeline_summary": result["timeline_summary"],
        "agents_used": result["agents_used"],
        "reasoning_mode": result["reasoning_mode"],
        "confidence": result["confidence"],
        "follow_up_questions": result["follow_up_questions"],
        "created_at": ai_msg.created_at.isoformat(),
    }


@router.get("/suggestions")
def get_suggestions(incident_id: Optional[str] = None):
    return {"incident_id": incident_id, "suggestions": SUGGESTION_CARDS}


@router.post("/chat")
def copilot_chat(payload: CopilotChatRequest, db: Session = Depends(get_db)):
    return _run_chat_turn(
        db,
        conversation_id=payload.conversation_id,
        incident_id=payload.incident_id,
        message=payload.message,
        context_flags=payload.context.model_dump(),
    )


@router.post("/chat/upload")
async def copilot_chat_with_attachment(
    message: str = Form(...),
    conversation_id: Optional[str] = Form(None),
    incident_id: Optional[str] = Form(None),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    filename = (file.filename or "attachment.txt").split("/")[-1].split("\\")[-1]
    ext = ("." + filename.rsplit(".", 1)[-1].lower()) if "." in filename else ""
    if ext not in ALLOWED_ATTACHMENT_EXTS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported attachment type '{ext}'. Allowed: {', '.join(sorted(ALLOWED_ATTACHMENT_EXTS))}.",
        )
    raw = await file.read(MAX_ATTACHMENT_BYTES + 1)
    if len(raw) > MAX_ATTACHMENT_BYTES:
        raise HTTPException(status_code=400, detail="Attachment exceeds 256 KB safety limit.")

    content = raw.decode("utf-8", errors="replace")
    return _run_chat_turn(
        db,
        conversation_id=conversation_id or None,
        incident_id=incident_id or None,
        message=message,
        context_flags={"include_evidence": True, "include_timeline": True, "include_hypotheses": True},
        attachment={"filename": filename, "content": content},
    )


@router.get("/conversations")
def list_conversations(
    search: Optional[str] = Query(None),
    incident_id: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    stmt = select(CopilotConversation)
    if incident_id:
        stmt = stmt.where(CopilotConversation.incident_id == incident_id)
    convs = list(db.scalars(stmt.order_by(desc(CopilotConversation.updated_at))))
    if search:
        q = search.strip().lower()
        convs = [c for c in convs if q in c.title.lower() or (c.incident_id and q in c.incident_id.lower())]

    items = []
    for c in convs:
        count = len(list(db.scalars(select(CopilotMessage.id).where(CopilotMessage.conversation_id == c.id))))
        items.append(_serialize_conversation(c, count))
    return {"items": items}


@router.post("/conversations")
def create_conversation(payload: CreateConversationRequest, db: Session = Depends(get_db)):
    if payload.incident_id:
        exists = db.scalar(select(Incident.id).where(Incident.incident_id == payload.incident_id))
        if not exists:
            raise HTTPException(status_code=404, detail=f"Incident {payload.incident_id} not found.")
    conv = CopilotConversation(
        id=f"CONV-{uuid.uuid4().hex[:10].upper()}",
        user_id="investigator",
        incident_id=payload.incident_id or None,
        title=payload.title or "New Investigation Chat",
    )
    db.add(conv)
    db.commit()
    db.refresh(conv)
    return _serialize_conversation(conv, 0)


@router.get("/conversations/{conversation_id}")
def get_conversation(conversation_id: str, db: Session = Depends(get_db)):
    conv = db.scalar(select(CopilotConversation).where(CopilotConversation.id == conversation_id))
    if not conv:
        raise HTTPException(status_code=404, detail=f"Conversation {conversation_id} not found.")
    msgs = list(
        db.scalars(
            select(CopilotMessage)
            .where(CopilotMessage.conversation_id == conv.id)
            .order_by(CopilotMessage.created_at.asc())
        )
    )
    data = _serialize_conversation(conv, len(msgs))
    data["messages"] = [_serialize_message(m) for m in msgs]
    return data


@router.patch("/conversations/{conversation_id}")
def update_conversation(
    conversation_id: str,
    payload: UpdateConversationRequest,
    db: Session = Depends(get_db),
):
    conv = db.scalar(select(CopilotConversation).where(CopilotConversation.id == conversation_id))
    if not conv:
        raise HTTPException(status_code=404, detail=f"Conversation {conversation_id} not found.")
    if payload.title is not None:
        conv.title = payload.title.strip()
    if payload.incident_id is not None:
        conv.incident_id = payload.incident_id or None
    conv.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(conv)
    return _serialize_conversation(conv)


@router.delete("/conversations/{conversation_id}")
def delete_conversation(conversation_id: str, db: Session = Depends(get_db)):
    conv = db.scalar(select(CopilotConversation).where(CopilotConversation.id == conversation_id))
    if not conv:
        raise HTTPException(status_code=404, detail=f"Conversation {conversation_id} not found.")
    db.delete(conv)
    db.commit()
    record_audit_event(
        db,
        actor="investigator",
        action="DELETE_COPILOT_CONVERSATION",
        target_type="system",
        target_id=conversation_id,
        result="SUCCESS",
    )
    return {"deleted": True, "conversation_id": conversation_id}


@router.post("/feedback")
def submit_feedback(payload: FeedbackRequest, db: Session = Depends(get_db)):
    msg = db.scalar(select(CopilotMessage).where(CopilotMessage.id == payload.message_id))
    if not msg:
        raise HTTPException(status_code=404, detail=f"Message {payload.message_id} not found.")
    fb = CopilotFeedback(
        message_id=payload.message_id,
        user_id="investigator",
        rating=payload.rating,
        comment=payload.comment,
    )
    db.add(fb)
    db.commit()
    record_audit_event(
        db,
        actor="investigator",
        action="COPILOT_FEEDBACK",
        target_type="system",
        target_id=payload.message_id,
        result="SUCCESS",
        metadata={"rating": payload.rating},
    )
    return {"status": "recorded", "message_id": payload.message_id, "rating": payload.rating}
