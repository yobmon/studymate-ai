from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies.auth import rate_limit_ai
from app.models.models import StudyMaterial, User
from app.schemas.schemas import SummarizeRequest, SummarizeResponse
from app.services.activity_service import log_activity
from app.services.ai_service import ai_service

router = APIRouter(prefix="/api/summarizer", tags=["Summarizer"])


@router.post("/{document_id}", response_model=SummarizeResponse)
def summarize_document(
    document_id: int,
    payload: SummarizeRequest | None = None,
    current_user: User = Depends(rate_limit_ai),
    db: Session = Depends(get_db),
):
    doc = db.scalar(
        select(StudyMaterial).where(
            StudyMaterial.id == document_id,
            StudyMaterial.user_id == current_user.id,
        )
    )
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")

    provider = (payload.ai_provider if payload else None) or current_user.ai_provider
    result = ai_service.summarize_document(text=doc.extracted_text, title=doc.title, provider=provider)

    doc.short_summary = result.short_summary
    doc.detailed_summary = result.detailed_summary
    doc.key_points = result.key_points
    doc.chapter_summaries = [item.model_dump() for item in result.chapter_summaries]
    doc.definitions = [item.model_dump() for item in result.definitions]
    doc.revision_notes = result.revision_notes
    db.commit()
    db.refresh(doc)

    mode = payload.mode if payload else "all"
    log_activity(
        db,
        user_id=current_user.id,
        activity_type="summary",
        title=f"Summarized '{doc.title}' ({mode})",
        subject=doc.subject,
        duration_minutes=10,
        metadata_json={"document_id": doc.id, "mode": mode},
    )

    return SummarizeResponse(
        document_id=doc.id,
        title=doc.title,
        short_summary=doc.short_summary,
        detailed_summary=doc.detailed_summary,
        key_points=doc.key_points,
        chapter_summaries=doc.chapter_summaries,
        definitions=doc.definitions,
        revision_notes=doc.revision_notes,
    )
