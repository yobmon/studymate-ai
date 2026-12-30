from datetime import datetime
from typing import Literal
from pydantic import BaseModel, EmailStr, Field


# ---------- Auth & Profile ----------

class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    education_level: str | None = Field(default=None, max_length=80)
    major_or_focus: str | None = Field(default=None, max_length=120)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


AIProvider = Literal["gemini", "ollama"]


class UserPublic(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    education_level: str | None = None
    major_or_focus: str | None = None
    study_goal: str | None = None
    daily_target_minutes: int
    ai_provider: str = "gemini"
    created_at: datetime

    model_config = {"from_attributes": True}


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserPublic


class ProfileUpdateRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    education_level: str | None = Field(default=None, max_length=80)
    major_or_focus: str | None = Field(default=None, max_length=120)
    study_goal: str | None = Field(default=None, max_length=500)
    daily_target_minutes: int | None = Field(default=None, ge=10, le=720)
    ai_provider: AIProvider | None = None


# ---------- Documents ----------

class DocumentSummaryItem(BaseModel):
    id: int
    title: str
    subject: str
    original_filename: str
    file_size_bytes: int
    page_count: int
    has_summary: bool
    created_at: datetime


class DocumentDetail(DocumentSummaryItem):
    extracted_text: str
    short_summary: str | None = None
    detailed_summary: str | None = None
    key_points: list[str] | None = None
    chapter_summaries: list[dict] | None = None
    definitions: list[dict] | None = None
    revision_notes: str | None = None


class SummarizeRequest(BaseModel):
    mode: Literal[
        "short",
        "detailed",
        "key_points",
        "chapters",
        "definitions",
        "revision_notes",
        "all",
    ] = "all"
    ai_provider: AIProvider | None = None


class SummarizeResponse(BaseModel):
    document_id: int
    title: str
    short_summary: str | None = None
    detailed_summary: str | None = None
    key_points: list[str] | None = None
    chapter_summaries: list[dict] | None = None
    definitions: list[dict] | None = None
    revision_notes: str | None = None


# ---------- AI Tutor ----------

class TutorChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    conversation_id: int | None = None
    subject: str = Field(default="General", max_length=120)
    material_id: int | None = None
    ai_provider: AIProvider | None = None


class ChatMessageOut(BaseModel):
    id: int
    role: str
    content: str
    created_at: datetime

    model_config = {"from_attributes": True}


class ConversationSummary(BaseModel):
    id: int
    title: str
    subject: str
    material_id: int | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ConversationDetail(ConversationSummary):
    messages: list[ChatMessageOut] = []


class TutorChatResponse(BaseModel):
    conversation: ConversationSummary
    user_message: ChatMessageOut
    assistant_message: ChatMessageOut


# ---------- Quizzes & Exams ----------

QuestionType = Literal["multiple_choice", "true_false", "short_answer"]
DifficultyLevel = Literal["easy", "medium", "hard"]


class QuizGenerateRequest(BaseModel):
    material_id: int | None = None
    subject: str = Field(default="General", min_length=1, max_length=120)
    topic: str | None = Field(default=None, max_length=200)
    difficulty: DifficultyLevel = "medium"
    num_questions: int = Field(default=5, ge=1, le=30)
    question_types: list[QuestionType] = Field(default=["multiple_choice"], min_length=1)
    title: str | None = Field(default=None, max_length=255)
    ai_provider: AIProvider | None = None


class ExamGenerateRequest(QuizGenerateRequest):
    num_questions: int = Field(default=10, ge=3, le=50)
    duration_minutes: int = Field(default=20, ge=5, le=180)


class QuestionPublic(BaseModel):
    """Question schema sent to the client BEFORE submission (no correct_answer or explanation)."""
    id: int
    order_index: int
    question_type: str
    question_text: str
    options: list[str] | None = None

    model_config = {"from_attributes": True}


class QuizSummary(BaseModel):
    id: int
    title: str
    subject: str
    topic: str | None = None
    difficulty: str
    is_exam: bool
    duration_minutes: int | None = None
    material_id: int | None = None
    question_count: int
    attempt_count: int
    best_score: float | None = None
    created_at: datetime


class QuizDetail(BaseModel):
    id: int
    title: str
    subject: str
    topic: str | None = None
    difficulty: str
    is_exam: bool
    duration_minutes: int | None = None
    material_id: int | None = None
    created_at: datetime
    questions: list[QuestionPublic]


class AnswerSubmission(BaseModel):
    question_id: int
    answer: str = ""


class QuizSubmitRequest(BaseModel):
    answers: list[AnswerSubmission]
    time_taken_seconds: int | None = Field(default=None, ge=0)


class GradedAnswerDetail(BaseModel):
    question_id: int
    question_type: str
    question_text: str
    options: list[str] | None = None
    student_answer: str
    correct_answer: str
    is_correct: bool
    ai_evaluated: bool = False
    ai_feedback: str | None = None
    explanation: str


class QuizAttemptResult(BaseModel):
    attempt_id: int
    quiz_id: int
    quiz_title: str
    subject: str
    difficulty: str
    is_exam: bool
    score: float
    total_questions: int
    correct_count: int
    time_taken_seconds: int | None = None
    completed_at: datetime
    answers_detail: list[GradedAnswerDetail]


# ---------- Dashboard & Progress ----------

class DashboardStats(BaseModel):
    student_name: str
    total_materials: int
    total_quizzes_completed: int
    average_quiz_score: float
    total_study_sessions: int
    progress_chart: list[dict]
    recent_documents: list[DocumentSummaryItem]


class ActivityOut(BaseModel):
    id: int
    activity_type: str
    title: str
    subject: str
    duration_minutes: int
    created_at: datetime

    model_config = {"from_attributes": True}


class ProgressOverview(BaseModel):
    total_quizzes_completed: int
    average_score: float
    highest_score: float
    lowest_score: float
    performance_by_subject: list[dict]
    performance_by_difficulty: list[dict]
    study_activity_over_time: list[dict]


class ProgressInsightsResponse(BaseModel):
    weak_topics: list[str]
    strong_topics: list[str]
    recommended_revision: list[str]
    next_steps: list[str]
    plan_summary: str
    generated_at: datetime
    based_on_attempts: int


# ---------- Coding Playground ----------

class PlaygroundFileOut(BaseModel):
    id: int
    project_id: int
    path: str
    language: str
    content: str
    updated_at: datetime

    model_config = {"from_attributes": True}


class PlaygroundProjectSummary(BaseModel):
    id: int
    name: str
    description: str | None = None
    language: str
    file_count: int = 0
    created_at: datetime
    updated_at: datetime


class PlaygroundProjectDetail(BaseModel):
    id: int
    name: str
    description: str | None = None
    language: str
    created_at: datetime
    updated_at: datetime
    files: list[PlaygroundFileOut] = []


class PlaygroundProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    description: str | None = Field(default=None, max_length=500)
    language: str = Field(default="web", max_length=40)


class PlaygroundProjectUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    description: str | None = Field(default=None, max_length=500)


class PlaygroundFileCreate(BaseModel):
    path: str = Field(min_length=1, max_length=255)
    content: str = ""


class PlaygroundFileUpdate(BaseModel):
    path: str | None = Field(default=None, min_length=1, max_length=255)
    content: str | None = None


class PlaygroundChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class PlaygroundChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    active_file_path: str | None = None
    console_errors: list[str] = Field(default_factory=list)
    history: list[PlaygroundChatMessage] = Field(default_factory=list)
    ai_provider: AIProvider | None = None


class PlaygroundChatResponse(BaseModel):
    reply: str
    suggested_file: str | None = None
    suggested_code: str | None = None


class PlaygroundAgentRequest(BaseModel):
    instruction: str = Field(min_length=1, max_length=4000)
    active_file_path: str | None = None
    console_errors: list[str] = Field(default_factory=list)
    ai_provider: AIProvider | None = None


class AgentToolStep(BaseModel):
    tool: str
    target: str | None = None
    status: str


class PlaygroundAgentResponse(BaseModel):
    explanation: str
    activity_logs: list[str]
    tool_steps: list[AgentToolStep]
    changed_files: list[str]
    files: list[PlaygroundFileOut]
    run_preview: bool = True
