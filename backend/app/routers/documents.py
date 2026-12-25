from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.models import StudyMaterial, User
from app.schemas.schemas import DocumentDetail, DocumentSummaryItem
from app.services.activity_service import log_activity
from app.services.pdf_service import delete_stored_pdf, save_and_extract_pdf

router = APIRouter(prefix="/api/documents", tags=["Documents"])


def _to_summary(doc: StudyMaterial) -> DocumentSummaryItem:
    return DocumentSummaryItem(
        id=doc.id,
        title=doc.title,
        subject=doc.subject,
        original_filename=doc.original_filename,
        file_size_bytes=doc.file_size_bytes,
        page_count=doc.page_count,
        has_summary=bool(doc.short_summary or doc.detailed_summary),
        created_at=doc.created_at,
    )


def _to_detail(doc: StudyMaterial) -> DocumentDetail:
    return DocumentDetail(
        id=doc.id,
        title=doc.title,
        subject=doc.subject,
        original_filename=doc.original_filename,
        file_size_bytes=doc.file_size_bytes,
        page_count=doc.page_count,
        has_summary=bool(doc.short_summary or doc.detailed_summary),
        created_at=doc.created_at,
        extracted_text=doc.extracted_text,
        short_summary=doc.short_summary,
        detailed_summary=doc.detailed_summary,
        key_points=doc.key_points,
        chapter_summaries=doc.chapter_summaries,
        definitions=doc.definitions,
        revision_notes=doc.revision_notes,
    )


@router.post("/upload", response_model=DocumentDetail, status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    title: str | None = Form(default=None),
    subject: str = Form(default="General"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stored_filename, file_size, page_count, extracted_text = await save_and_extract_pdf(file)
    clean_title = (title or "").strip() or (file.filename or "Untitled Document").rsplit(".", 1)[0]
    clean_subject = subject.strip() or "General"

    doc = StudyMaterial(
        user_id=current_user.id,
        title=clean_title[:255],
        subject=clean_subject[:120],
        original_filename=(file.filename or "document.pdf")[:255],
        stored_filename=stored_filename,
        file_size_bytes=file_size,
        page_count=page_count,
        extracted_text=extracted_text,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    log_activity(
        db,
        user_id=current_user.id,
        activity_type="upload",
        title=f"Uploaded '{doc.title}'",
        subject=doc.subject,
        duration_minutes=5,
        metadata_json={"document_id": doc.id, "pages": doc.page_count},
    )
    return _to_detail(doc)


@router.get("", response_model=list[DocumentSummaryItem])
def list_documents(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    docs = db.scalars(
        select(StudyMaterial)
        .where(StudyMaterial.user_id == current_user.id)
        .order_by(desc(StudyMaterial.created_at))
    ).all()
    return [_to_summary(d) for d in docs]


@router.get("/{document_id}", response_model=DocumentDetail)
def get_document(
    document_id: int,
    current_user: User = Depends(get_current_user),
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
    return _to_detail(doc)


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(
    document_id: int,
    current_user: User = Depends(get_current_user),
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
    stored_filename = doc.stored_filename
    db.delete(doc)
    db.commit()
    delete_stored_pdf(stored_filename)
    return None
