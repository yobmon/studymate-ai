from concurrent.futures import ThreadPoolExecutor
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies.auth import get_current_user, rate_limit_ai
from app.models.models import Question, Quiz, QuizAttempt, StudyMaterial, User
from app.schemas.schemas import (
    GradedAnswerDetail,
    QuestionPublic,
    QuizAttemptResult,
    QuizDetail,
    QuizGenerateRequest,
    QuizSubmitRequest,
    QuizSummary,
)
from app.services.activity_service import log_activity
from app.services.ai_service import ai_service

router = APIRouter(prefix="/api/quizzes", tags=["Quizzes"])


def to_quiz_summary(quiz: Quiz) -> QuizSummary:
    scores = [a.score for a in quiz.attempts]
    return QuizSummary(
        id=quiz.id,
        title=quiz.title,
        subject=quiz.subject,
        topic=quiz.topic,
        difficulty=quiz.difficulty,
        is_exam=quiz.is_exam,
        duration_minutes=quiz.duration_minutes,
        material_id=quiz.material_id,
        question_count=len(quiz.questions),
        attempt_count=len(quiz.attempts),
        best_score=max(scores) if scores else None,
        created_at=quiz.created_at,
    )


def to_quiz_detail(quiz: Quiz) -> QuizDetail:
    return QuizDetail(
        id=quiz.id,
        title=quiz.title,
        subject=quiz.subject,
        topic=quiz.topic,
        difficulty=quiz.difficulty,
        is_exam=quiz.is_exam,
        duration_minutes=quiz.duration_minutes,
        material_id=quiz.material_id,
        created_at=quiz.created_at,
        questions=[QuestionPublic.model_validate(q) for q in quiz.questions],
    )


def create_quiz_or_exam(
    db: Session,
    user: User,
    payload: QuizGenerateRequest,
    is_exam: bool = False,
    duration_minutes: int | None = None,
) -> Quiz:
    material: StudyMaterial | None = None
    if payload.material_id is not None:
        material = db.scalar(
            select(StudyMaterial).where(
                StudyMaterial.id == payload.material_id,
                StudyMaterial.user_id == user.id,
            )
        )
        if not material:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Study material not found.",
            )

    subject = payload.subject.strip() or (material.subject if material else "General")
    generated = ai_service.generate_quiz(
        subject=subject,
        topic=payload.topic,
        difficulty=payload.difficulty,
        num_questions=payload.num_questions,
        question_types=list(payload.question_types),
        document_text=material.extracted_text if material else None,
        document_title=material.title if material else None,
        provider=payload.ai_provider or user.ai_provider,
    )

    default_title = (
        f"{subject} {'Practice Exam' if is_exam else 'Quiz'}"
        + (f": {payload.topic}" if payload.topic else "")
    )
    quiz = Quiz(
        user_id=user.id,
        material_id=material.id if material else None,
        title=(payload.title or default_title)[:255],
        subject=subject[:120],
        topic=payload.topic,
        difficulty=payload.difficulty,
        is_exam=is_exam,
        duration_minutes=duration_minutes,
    )
    db.add(quiz)
    db.flush()

    for idx, q in enumerate(generated.questions):
        question = Question(
            quiz_id=quiz.id,
            order_index=idx,
            question_type=q.question_type,
            question_text=q.question_text,
            options=q.options,
            correct_answer=q.correct_answer,
            explanation=q.explanation,
        )
        db.add(question)

    db.commit()
    db.refresh(quiz)
    return quiz


def grade_and_save_attempt(
    db: Session,
    user: User,
    quiz: Quiz,
    payload: QuizSubmitRequest,
) -> QuizAttemptResult:
    answer_map = {item.question_id: item.answer.strip() for item in payload.answers}

    short_questions = [q for q in quiz.questions if q.question_type == "short_answer"]
    short_grades: dict[int, tuple[bool, str]] = {}
    if short_questions:
        def _grade_one(q: Question) -> tuple[int, bool, str]:
            grade = ai_service.grade_short_answer(
                question_text=q.question_text,
                correct_answer=q.correct_answer,
                student_answer=answer_map.get(q.id, ""),
                provider=user.ai_provider,
            )
            return q.id, grade.is_correct, grade.feedback

        with ThreadPoolExecutor(max_workers=min(5, len(short_questions))) as pool:
            for q_id, is_ok, fb in pool.map(_grade_one, short_questions):
                short_grades[q_id] = (is_ok, fb)

    graded_details: list[GradedAnswerDetail] = []
    correct_count = 0

    for question in quiz.questions:
        student_ans = answer_map.get(question.id, "")
        ai_evaluated = False
        ai_feedback: str | None = None

        if question.question_type == "short_answer":
            is_correct, ai_feedback = short_grades[question.id]
            ai_evaluated = True
        else:
            is_correct = student_ans.casefold() == question.correct_answer.strip().casefold()

        if is_correct:
            correct_count += 1

        graded_details.append(
            GradedAnswerDetail(
                question_id=question.id,
                question_type=question.question_type,
                question_text=question.question_text,
                options=question.options,
                student_answer=student_ans,
                correct_answer=question.correct_answer,
                is_correct=is_correct,
                ai_evaluated=ai_evaluated,
                ai_feedback=ai_feedback,
                explanation=question.explanation,
            )
        )

    total_questions = len(quiz.questions)
    score = round((correct_count / total_questions) * 100, 1) if total_questions > 0 else 0.0

    attempt = QuizAttempt(
        user_id=user.id,
        quiz_id=quiz.id,
        score=score,
        total_questions=total_questions,
        correct_count=correct_count,
        time_taken_seconds=payload.time_taken_seconds,
        answers_detail=[d.model_dump() for d in graded_details],
    )
    db.add(attempt)
    db.commit()
    db.refresh(attempt)

    duration_mins = max(1, (payload.time_taken_seconds or 300) // 60)
    log_activity(
        db,
        user_id=user.id,
        activity_type="exam" if quiz.is_exam else "quiz",
        title=f"Completed '{quiz.title}' ({score}%)",
        subject=quiz.subject,
        duration_minutes=duration_mins,
        metadata_json={"quiz_id": quiz.id, "attempt_id": attempt.id, "score": score},
    )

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
        answers_detail=graded_details,
    )


@router.post("/generate", response_model=QuizDetail, status_code=status.HTTP_201_CREATED)
def generate_quiz(
    payload: QuizGenerateRequest,
    current_user: User = Depends(rate_limit_ai),
    db: Session = Depends(get_db),
):
    quiz = create_quiz_or_exam(db, current_user, payload, is_exam=False)
    return to_quiz_detail(quiz)


@router.get("", response_model=list[QuizSummary])
def list_quizzes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    quizzes = db.scalars(
        select(Quiz)
        .where(Quiz.user_id == current_user.id, Quiz.is_exam == False)  # noqa: E712
        .order_by(desc(Quiz.created_at))
    ).all()
    return [to_quiz_summary(q) for q in quizzes]


@router.get("/{quiz_id}", response_model=QuizDetail)
def get_quiz(
    quiz_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    quiz = db.scalar(
        select(Quiz).where(Quiz.id == quiz_id, Quiz.user_id == current_user.id)
    )
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found.")
    return to_quiz_detail(quiz)


@router.post("/{quiz_id}/submit", response_model=QuizAttemptResult)
def submit_quiz(
    quiz_id: int,
    payload: QuizSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    quiz = db.scalar(
        select(Quiz).where(Quiz.id == quiz_id, Quiz.user_id == current_user.id)
    )
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found.")
    return grade_and_save_attempt(db, current_user, quiz, payload)
