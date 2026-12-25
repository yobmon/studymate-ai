from sqlalchemy.orm import Session
from app.models.models import StudyActivity


def log_activity(
    db: Session,
    user_id: int,
    activity_type: str,
    title: str,
    subject: str = "General",
    duration_minutes: int = 5,
    metadata_json: dict | None = None,
) -> StudyActivity:
    activity = StudyActivity(
        user_id=user_id,
        activity_type=activity_type,
        title=title,
        subject=subject or "General",
        duration_minutes=duration_minutes,
        metadata_json=metadata_json,
    )
    db.add(activity)
    db.commit()
    db.refresh(activity)
    return activity
