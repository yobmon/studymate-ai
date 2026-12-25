from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies.auth import get_current_user, rate_limit_ai
from app.models.models import Quiz, QuizAttempt, User
from app.routers.quizzes import (
    create_quiz_or_exam,
    grade_and_save_attempt,
    to_quiz_detail,
    to_quiz_summary,
)
from app.schemas.schemas import (
    ExamGenerateRequest,
    GradedAnswerDetail,
    QuizAttemptResult,
    QuizDetail,
    QuizSubmitRequest,
    QuizSummary,
)

router = APIRouter(prefix="/api/exams", tags=["Practice Exams"])


@router.post("/generate", response_model=QuizDetail, status_code=status.HTTP_201_CREATED)
def generate_exam(
    payload: ExamGenerateRequest,
    current_user: User = Depends(rate_limit_ai),
    db: Session = Depends(get_db),
):
    exam = create_quiz_or_exam(
        db,
        current_user,
        payload,
        is_exam=True,
        duration_minutes=payload.duration_minutes,
    )
    return to_quiz_detail(exam)


@router.get("", response_model=list[QuizSummary])
def list_exams(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exams = db.scalars(
        select(Quiz)
        .where(Quiz.user_id == current_user.id, Quiz.is_exam == True)  # noqa: E712
        .order_by(desc(Quiz.created_at))
    ).all()
    return [to_quiz_summary(e) for e in exams]


@router.get("/attempts/{attempt_id}", response_model=QuizAttemptResult)
def get_exam_attempt(
    attempt_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    attempt = db.scalar(
        select(QuizAttempt).where(
            QuizAttempt.id == attempt_id,
            QuizAttempt.user_id == current_user.id,
        )
    )
    if not attempt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exam result not found.")
    quiz = attempt.quiz
    return QuizAttemptResult(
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


@router.get("/{exam_id}", response_model=QuizDetail)
def get_exam(
    exam_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exam = db.scalar(
        select(Quiz).where(
            Quiz.id == exam_id,
            Quiz.user_id == current_user.id,
            Quiz.is_exam == True,  # noqa: E712
        )
    )
    if not exam:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Practice exam not found.")
    return to_quiz_detail(exam)


@router.post("/{exam_id}/submit", response_model=QuizAttemptResult)
def submit_exam(
    exam_id: int,
    payload: QuizSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exam = db.scalar(
        select(Quiz).where(
            Quiz.id == exam_id,
            Quiz.user_id == current_user.id,
            Quiz.is_exam == True,  # noqa: E712
        )
    )
    if not exam:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Practice exam not found.")
    return grade_and_save_attempt(db, current_user, exam, payload)
