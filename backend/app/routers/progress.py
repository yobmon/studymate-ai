from collections import defaultdict
from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from sqlalchemy import desc, select
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies.auth import get_current_user, rate_limit_ai
from app.models.models import QuizAttempt, StudyActivity, StudyPlan, User
from app.schemas.schemas import (
    GradedAnswerDetail,
    ProgressInsightsResponse,
    ProgressOverview,
    QuizAttemptResult,
)
from app.services.ai_service import ai_service

router = APIRouter(prefix="/api/progress", tags=["Learning Progress"])


def _compute_overview(db: Session, user_id: int) -> ProgressOverview:
    attempts = db.scalars(
        select(QuizAttempt)
        .where(QuizAttempt.user_id == user_id)
        .order_by(QuizAttempt.completed_at.asc())
    ).all()

    total = len(attempts)
    if total == 0:
        avg_score = highest = lowest = 0.0
    else:
        scores = [a.score for a in attempts]
        avg_score = round(sum(scores) / total, 1)
        highest = round(max(scores), 1)
        lowest = round(min(scores), 1)

    by_subject: dict[str, list[float]] = defaultdict(list)
    by_difficulty: dict[str, list[float]] = defaultdict(list)
    for attempt in attempts:
        by_subject[attempt.quiz.subject].append(attempt.score)
        by_difficulty[attempt.quiz.difficulty].append(attempt.score)

    perf_subject = [
        {"subject": subj, "average_score": round(sum(vals) / len(vals), 1), "attempts": len(vals)}
        for subj, vals in by_subject.items()
    ]
    perf_difficulty = [
        {"difficulty": diff.capitalize(), "average_score": round(sum(vals) / len(vals), 1), "attempts": len(vals)}
        for diff, vals in by_difficulty.items()
    ]

    activities = db.scalars(
        select(StudyActivity)
        .where(StudyActivity.user_id == user_id)
        .order_by(StudyActivity.created_at.asc())
    ).all()
    activity_by_day: dict[str, dict] = defaultdict(lambda: {"sessions": 0, "minutes": 0})
    for act in activities:
        day = act.created_at.strftime("%b %d")
        activity_by_day[day]["sessions"] += 1
        activity_by_day[day]["minutes"] += act.duration_minutes

    study_activity_over_time = [
        {"date": day, "sessions": data["sessions"], "minutes": data["minutes"]}
        for day, data in list(activity_by_day.items())[-14:]
    ]

    return ProgressOverview(
        total_quizzes_completed=total,
        average_score=avg_score,
        highest_score=highest,
        lowest_score=lowest,
        performance_by_subject=perf_subject,
        performance_by_difficulty=perf_difficulty,
        study_activity_over_time=study_activity_over_time,
    )


@router.get("/overview", response_model=ProgressOverview)
def get_progress_overview(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return _compute_overview(db, current_user.id)


@router.get("/history", response_model=list[QuizAttemptResult])
def get_progress_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    attempts = db.scalars(
        select(QuizAttempt)
        .where(QuizAttempt.user_id == current_user.id)
        .order_by(desc(QuizAttempt.completed_at))
        .limit(30)
    ).all()
    results: list[QuizAttemptResult] = []
    for attempt in attempts:
        quiz = attempt.quiz
        results.append(
            QuizAttemptResult(
                attempt_id=attempt.id,
                quiz_id=quiz.id,
                quiz_title=quiz.title,
                subject=quiz.subject,
                difficulty=quiz.difficulty,
                is_exam=quiz.is_exam,
                score=attempt.score,
                total_questions=attempt.total_questions,
                correct_count=attempt.correct_count,
                time_taken_seconds=attempt.time_taken_seconds,
                completed_at=attempt.completed_at,
                answers_detail=[GradedAnswerDetail.model_validate(d) for d in attempt.answers_detail],
            )
        )
    return results


@router.get("/insights", response_model=ProgressInsightsResponse)
def get_progress_insights(
    current_user: User = Depends(rate_limit_ai),
    db: Session = Depends(get_db),
):
    overview = _compute_overview(db, current_user.id)
    if overview.total_quizzes_completed == 0:
        return ProgressInsightsResponse(
            weak_topics=[],
            strong_topics=[],
            recommended_revision=["Upload a study document or take your first quiz to unlock personalized insights."],
            next_steps=["Generate a 5-question quiz in a subject you are studying today."],
            plan_summary="No quiz or exam attempts recorded yet. Complete your first assessment so StudyMate AI can analyze your real performance.",
            generated_at=datetime.now(timezone.utc).replace(tzinfo=None),
            based_on_attempts=0,
        )

    performance_payload = {
        "total_quizzes_completed": overview.total_quizzes_completed,
        "average_score": overview.average_score,
        "highest_score": overview.highest_score,
        "lowest_score": overview.lowest_score,
        "performance_by_subject": overview.performance_by_subject,
        "performance_by_difficulty": overview.performance_by_difficulty,
    }
    insights = ai_service.generate_learning_insights(
        performance_payload,
        provider=current_user.ai_provider,
    )

    plan = StudyPlan(
        user_id=current_user.id,
        weak_topics=insights.weak_topics,
        strong_topics=insights.strong_topics,
        recommended_revision=insights.recommended_revision,
        next_steps=insights.next_steps,
        plan_summary=insights.plan_summary,
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)

    return ProgressInsightsResponse(
        weak_topics=plan.weak_topics,
        strong_topics=plan.strong_topics,
        recommended_revision=plan.recommended_revision,
        next_steps=plan.next_steps,
        plan_summary=plan.plan_summary,
        generated_at=plan.created_at,
        based_on_attempts=overview.total_quizzes_completed,
    )
