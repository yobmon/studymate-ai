from collections import defaultdict
from fastapi import APIRouter, Depends
from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.models import QuizAttempt, StudyActivity, StudyMaterial, User
from app.schemas.schemas import ActivityOut, DashboardStats, DocumentSummaryItem

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


def _to_doc_item(doc: StudyMaterial) -> DocumentSummaryItem:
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


@router.get("/stats", response_model=DashboardStats)
def get_dashboard_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    total_materials = db.scalar(
        select(func.count(StudyMaterial.id)).where(StudyMaterial.user_id == current_user.id)
    ) or 0

    attempts = db.scalars(
        select(QuizAttempt)
        .where(QuizAttempt.user_id == current_user.id)
        .order_by(QuizAttempt.completed_at.asc())
    ).all()

    total_quizzes = len(attempts)
    avg_score = round(sum(a.score for a in attempts) / total_quizzes, 1) if total_quizzes > 0 else 0.0

    total_sessions = db.scalar(
        select(func.count(StudyActivity.id)).where(StudyActivity.user_id == current_user.id)
    ) or 0

    # Group quiz scores by date for the learning progress chart
    by_date: dict[str, list[float]] = defaultdict(list)
    for attempt in attempts[-20:]:
        day = attempt.completed_at.strftime("%b %d")
        by_date[day].append(attempt.score)

    progress_chart = [
        {"date": day, "score": round(sum(scores) / len(scores), 1), "attempts": len(scores)}
        for day, scores in by_date.items()
    ]

    recent_docs = db.scalars(
        select(StudyMaterial)
        .where(StudyMaterial.user_id == current_user.id)
        .order_by(desc(StudyMaterial.created_at))
        .limit(5)
    ).all()

    return DashboardStats(
        student_name=current_user.full_name,
        total_materials=total_materials,
        total_quizzes_completed=total_quizzes,
        average_quiz_score=avg_score,
        total_study_sessions=total_sessions,
        progress_chart=progress_chart,
        recent_documents=[_to_doc_item(d) for d in recent_docs],
    )


@router.get("/activities", response_model=list[ActivityOut])
def get_recent_activities(
    limit: int = 12,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    safe_limit = min(max(limit, 1), 50)
    activities = db.scalars(
        select(StudyActivity)
        .where(StudyActivity.user_id == current_user.id)
        .order_by(desc(StudyActivity.created_at))
        .limit(safe_limit)
    ).all()
    return [ActivityOut.model_validate(a) for a in activities]
