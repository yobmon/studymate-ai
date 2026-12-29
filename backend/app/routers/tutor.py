from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies.auth import get_current_user, rate_limit_ai
from app.models.models import ChatMessage, Conversation, StudyMaterial, User
from app.schemas.schemas import (
    ChatMessageOut,
    ConversationDetail,
    ConversationSummary,
    TutorChatRequest,
    TutorChatResponse,
)
from app.services.activity_service import log_activity
from app.services.ai_service import ai_service

router = APIRouter(prefix="/api/tutor", tags=["AI Tutor"])


@router.post("/chat", response_model=TutorChatResponse)
def tutor_chat(
    payload: TutorChatRequest,
    current_user: User = Depends(rate_limit_ai),
    db: Session = Depends(get_db),
):
    conversation: Conversation | None = None
    if payload.conversation_id is not None:
        conversation = db.scalar(
            select(Conversation).where(
                Conversation.id == payload.conversation_id,
                Conversation.user_id == current_user.id,
            )
        )
        if not conversation:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Conversation not found.",
            )

    material: StudyMaterial | None = None
    target_material_id = payload.material_id or (conversation.material_id if conversation else None)
    if target_material_id is not None:
        material = db.scalar(
            select(StudyMaterial).where(
                StudyMaterial.id == target_material_id,
                StudyMaterial.user_id == current_user.id,
            )
        )
        if not material:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Referenced study material not found.",
            )

    if conversation is None:
        title = payload.message.strip()[:60]
        if len(payload.message.strip()) > 60:
            title += "..."
        conversation = Conversation(
            user_id=current_user.id,
            title=title or "New Study Session",
            subject=payload.subject.strip() or "General",
            material_id=material.id if material else None,
        )
        db.add(conversation)
        db.commit()
        db.refresh(conversation)

    history = [
        {"role": msg.role, "content": msg.content}
        for msg in conversation.messages
    ]

    reply_text = ai_service.tutor_reply(
        history=history,
        user_message=payload.message.strip(),
        subject=conversation.subject,
        document_title=material.title if material else None,
        document_text=material.extracted_text if material else None,
        provider=payload.ai_provider or current_user.ai_provider,
    )

    user_msg = ChatMessage(
        conversation_id=conversation.id,
        role="user",
        content=payload.message.strip(),
    )
    assistant_msg = ChatMessage(
        conversation_id=conversation.id,
        role="assistant",
        content=reply_text,
    )
    db.add_all([user_msg, assistant_msg])
    db.commit()
    db.refresh(user_msg)
    db.refresh(assistant_msg)
    db.refresh(conversation)

    log_activity(
        db,
        user_id=current_user.id,
        activity_type="tutor",
        title=f"AI Tutor: {conversation.title}",
        subject=conversation.subject,
        duration_minutes=5,
        metadata_json={"conversation_id": conversation.id},
    )

    return TutorChatResponse(
        conversation=ConversationSummary.model_validate(conversation),
        user_message=ChatMessageOut.model_validate(user_msg),
        assistant_message=ChatMessageOut.model_validate(assistant_msg),
    )


@router.get("/conversations", response_model=list[ConversationSummary])
def list_conversations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conversations = db.scalars(
        select(Conversation)
        .where(Conversation.user_id == current_user.id)
        .order_by(desc(Conversation.updated_at))
    ).all()
    return [ConversationSummary.model_validate(c) for c in conversations]


@router.get("/conversations/{conversation_id}", response_model=ConversationDetail)
def get_conversation(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conversation = db.scalar(
        select(Conversation).where(
            Conversation.id == conversation_id,
            Conversation.user_id == current_user.id,
        )
    )
    if not conversation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found.",
        )
    return ConversationDetail.model_validate(conversation)


@router.delete("/conversations/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conversation = db.scalar(
        select(Conversation).where(
            Conversation.id == conversation_id,
            Conversation.user_id == current_user.id,
        )
    )
    if not conversation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found.",
        )
    db.delete(conversation)
    db.commit()
    return None
