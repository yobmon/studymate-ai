from pathlib import Path
import re
import uuid
from fastapi import HTTPException, UploadFile, status
from pypdf import PdfReader
from app.core.config import settings


def get_upload_dir() -> Path:
    path = Path(settings.upload_dir)
    path.mkdir(parents=True, exist_ok=True)
    return path


async def save_and_extract_pdf(file: UploadFile) -> tuple[str, int, int, str]:
    """
    Validate an uploaded PDF, save it to disk, and extract its text & page count.
    Returns (stored_filename, file_size_bytes, page_count, extracted_text).
    """
    filename = file.filename or "document.pdf"
    if not filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF files (.pdf) are supported.",
        )

    allowed_content_types = {"application/pdf", "application/x-pdf", "application/octet-stream", ""}
    if file.content_type and file.content_type.lower() not in allowed_content_types:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file content type. Please upload a valid PDF.",
        )

    raw_bytes = await file.read()
    file_size = len(raw_bytes)
    if file_size == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    if file_size > settings.max_file_size_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds maximum allowed size of {settings.max_file_size_mb} MB.",
        )

    if not raw_bytes.startswith(b"%PDF"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File does not appear to be a valid PDF document.",
        )

    stored_filename = f"{uuid.uuid4().hex}.pdf"
    target_path = get_upload_dir() / stored_filename
    target_path.write_bytes(raw_bytes)

    try:
        reader = PdfReader(str(target_path))
        pages_text: list[str] = []
        for idx, page in enumerate(reader.pages, start=1):
            text = (page.extract_text() or "").strip()
            if text:
                pages_text.append(f"[Page {idx}]\n{text}")
        extracted_text = "\n\n".join(pages_text).strip()
        page_count = len(reader.pages)
    except Exception as exc:
        target_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not parse the PDF file. It may be corrupted or encrypted.",
        ) from exc

    if not extracted_text:
        extracted_text = "[No extractable text found in this PDF. It may be scanned images.]"

    return stored_filename, file_size, page_count, extracted_text


def delete_stored_pdf(stored_filename: str) -> None:
    target_path = get_upload_dir() / stored_filename
    if target_path.exists():
        target_path.unlink(missing_ok=True)


def chunk_text(text: str, chunk_size: int = 8000, overlap: int = 400) -> list[str]:
    """Split long document text into overlapping chunks along paragraph/sentence boundaries."""
    cleaned = re.sub(r"\n{3,}", "\n\n", text.strip())
    if len(cleaned) <= chunk_size:
        return [cleaned] if cleaned else []

    chunks: list[str] = []
    start = 0
    length = len(cleaned)
    while start < length:
        end = min(start + chunk_size, length)
        if end < length:
            split_at = cleaned.rfind("\n\n", start + chunk_size // 2, end)
            if split_at == -1:
                split_at = cleaned.rfind(". ", start + chunk_size // 2, end)
            if split_at != -1:
                end = split_at + 1
        chunks.append(cleaned[start:end].strip())
        if end >= length:
            break
        start = max(end - overlap, start + 1)
    return [c for c in chunks if c]
