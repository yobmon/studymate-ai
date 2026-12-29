from app.core.config import settings
from app.services.ai_service import (
    ChapterSummaryItem,
    DefinitionItem,
    GeneratedQuestionItem,
    GeneratedQuizOutput,
    LearningInsightsOutput,
    ShortAnswerGradeOutput,
    SummaryOutput,
    ai_service,
)
from tests.conftest import make_minimal_pdf_bytes


def register_and_login(client, email="student@example.com", name="Alex Rivera", password="Password123!"):
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": name,
            "email": email,
            "password": password,
            "education_level": "Undergraduate",
            "major_or_focus": "Computer Science",
        },
    )
    assert res.status_code == 201, res.text
    data = res.json()
    return data["access_token"], data["user"]


def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_register_login_and_me(client):
    token, user = register_and_login(client)
    assert user["email"] == "student@example.com"

    # Duplicate registration fails
    dup = client.post(
        "/api/auth/register",
        json={"full_name": "Alex", "email": "student@example.com", "password": "Password123!"},
    )
    assert dup.status_code == 409

    # Login succeeds
    login_res = client.post(
        "/api/auth/login",
        json={"email": "student@example.com", "password": "Password123!"},
    )
    assert login_res.status_code == 200
    assert "access_token" in login_res.json()

    # /me returns authenticated user
    me_res = client.get("/api/auth/me", headers=auth_headers(token))
    assert me_res.status_code == 200
    assert me_res.json()["full_name"] == "Alex Rivera"

    # Unauthenticated request is rejected
    unauth = client.get("/api/auth/me")
    assert unauth.status_code == 401


def test_profile_update(client):
    token, _ = register_and_login(client)
    res = client.put(
        "/api/profile",
        headers=auth_headers(token),
        json={"study_goal": "Master Algorithms", "daily_target_minutes": 90},
    )
    assert res.status_code == 200
    assert res.json()["study_goal"] == "Master Algorithms"
    assert res.json()["daily_target_minutes"] == 90


def test_document_upload_validation_isolation_and_summarization(client, monkeypatch):
    token1, _ = register_and_login(client, email="s1@example.com")
    token2, _ = register_and_login(client, email="s2@example.com")

    # Reject non-PDF
    bad = client.post(
        "/api/documents/upload",
        headers=auth_headers(token1),
        files={"file": ("notes.txt", b"hello world", "text/plain")},
    )
    assert bad.status_code == 400

    # Upload valid PDF
    pdf_bytes = make_minimal_pdf_bytes("Biology cell structure and mitochondria.")
    up = client.post(
        "/api/documents/upload",
        headers=auth_headers(token1),
        data={"title": "Cell Biology", "subject": "Biology"},
        files={"file": ("cell_biology.pdf", pdf_bytes, "application/pdf")},
    )
    assert up.status_code == 201, up.text
    doc = up.json()
    assert doc["title"] == "Cell Biology"
    assert doc["page_count"] == 1
    assert "mitochondria" in doc["extracted_text"].lower()

    # User 2 cannot access User 1's document
    forbidden = client.get(f"/api/documents/{doc['id']}", headers=auth_headers(token2))
    assert forbidden.status_code == 404

    # Mock AI summarization
    monkeypatch.setattr(
        ai_service,
        "summarize_document",
        lambda text, title: SummaryOutput(
            short_summary="Cells are the basic unit of life.",
            detailed_summary="Detailed overview of cell structure and mitochondria.",
            key_points=["Mitochondria produce ATP", "Cells have membranes"],
            chapter_summaries=[ChapterSummaryItem(chapter="Section 1", summary="Cell basics")],
            definitions=[DefinitionItem(term="Mitochondria", definition="Powerhouse of the cell")],
            revision_notes="- Review ATP synthesis",
        ),
    )

    sum_res = client.post(
        f"/api/summarizer/{doc['id']}",
        headers=auth_headers(token1),
        json={"mode": "all"},
    )
    assert sum_res.status_code == 200, sum_res.text
    sdata = sum_res.json()
    assert sdata["short_summary"] == "Cells are the basic unit of life."
    assert len(sdata["definitions"]) == 1

    # Delete document
    del_res = client.delete(f"/api/documents/{doc['id']}", headers=auth_headers(token1))
    assert del_res.status_code == 204


def test_ai_tutor_chat_and_conversations(client, monkeypatch):
    token, _ = register_and_login(client)
    monkeypatch.setattr(
        ai_service,
        "tutor_reply",
        lambda **kwargs: f"Great question about {kwargs.get('subject', 'General')}! Step 1: break it down.",
    )

    chat1 = client.post(
        "/api/tutor/chat",
        headers=auth_headers(token),
        json={"message": "Explain recursion simply", "subject": "Programming"},
    )
    assert chat1.status_code == 200, chat1.text
    conv_id = chat1.json()["conversation"]["id"]
    assert "Step 1" in chat1.json()["assistant_message"]["content"]

    # Follow-up in same conversation
    chat2 = client.post(
        "/api/tutor/chat",
        headers=auth_headers(token),
        json={"conversation_id": conv_id, "message": "Give me a Python example"},
    )
    assert chat2.status_code == 200

    conv_detail = client.get(f"/api/tutor/conversations/{conv_id}", headers=auth_headers(token))
    assert conv_detail.status_code == 200
    assert len(conv_detail.json()["messages"]) == 4

    del_res = client.delete(f"/api/tutor/conversations/{conv_id}", headers=auth_headers(token))
    assert del_res.status_code == 204


def test_quiz_exam_and_progress_flow(client, monkeypatch):
    token, _ = register_and_login(client)

    monkeypatch.setattr(
        ai_service,
        "generate_quiz",
        lambda **kwargs: GeneratedQuizOutput(
            questions=[
                GeneratedQuestionItem(
                    question_type="multiple_choice",
                    question_text="What is 2 + 2?",
                    options=["3", "4", "5", "6"],
                    correct_answer="4",
                    explanation="2 plus 2 equals 4.",
                ),
                GeneratedQuestionItem(
                    question_type="true_false",
                    question_text="The Earth orbits the Sun.",
                    options=["True", "False"],
                    correct_answer="True",
                    explanation="Earth revolves around the Sun.",
                ),
                GeneratedQuestionItem(
                    question_type="short_answer",
                    question_text="Define photosynthesis briefly.",
                    options=None,
                    correct_answer="Plants convert light into chemical energy.",
                    explanation="Chlorophyll captures sunlight to synthesize glucose.",
                ),
            ]
        ),
    )
    monkeypatch.setattr(
        ai_service,
        "grade_short_answer",
        lambda **kwargs: ShortAnswerGradeOutput(
            is_correct=True,
            feedback="Accurate explanation of photosynthesis.",
        ),
    )
    monkeypatch.setattr(
        ai_service,
        "generate_learning_insights",
        lambda perf: LearningInsightsOutput(
            weak_topics=[],
            strong_topics=["Math"],
            recommended_revision=["Keep practicing short-answer explanations"],
            next_steps=["Try a Hard difficulty quiz"],
            plan_summary="Strong start with 100% accuracy.",
        ),
    )

    gen = client.post(
        "/api/quizzes/generate",
        headers=auth_headers(token),
        json={
            "subject": "Science",
            "difficulty": "medium",
            "num_questions": 3,
            "question_types": ["multiple_choice", "true_false", "short_answer"],
        },
    )
    assert gen.status_code == 201, gen.text
    quiz = gen.json()
    assert len(quiz["questions"]) == 3
    # Ensure answers are NOT leaked before submission
    assert "correct_answer" not in quiz["questions"][0]

    # Submit quiz
    answers = [
        {"question_id": quiz["questions"][0]["id"], "answer": "4"},
        {"question_id": quiz["questions"][1]["id"], "answer": "True"},
        {"question_id": quiz["questions"][2]["id"], "answer": "Plants use sunlight to make food."},
    ]
    sub = client.post(
        f"/api/quizzes/{quiz['id']}/submit",
        headers=auth_headers(token),
        json={"answers": answers, "time_taken_seconds": 120},
    )
    assert sub.status_code == 200, sub.text
    result = sub.json()
    assert result["score"] == 100.0
    assert result["correct_count"] == 3
    assert result["answers_detail"][2]["ai_evaluated"] is True

    # Practice exam generation & submission
    exam_gen = client.post(
        "/api/exams/generate",
        headers=auth_headers(token),
        json={"subject": "Science", "difficulty": "hard", "num_questions": 3, "duration_minutes": 15},
    )
    assert exam_gen.status_code == 201
    exam = exam_gen.json()
    assert exam["is_exam"] is True
    assert exam["duration_minutes"] == 15

    # Dashboard & Progress
    dash = client.get("/api/dashboard/stats", headers=auth_headers(token))
    assert dash.status_code == 200
    assert dash.json()["total_quizzes_completed"] == 1
    assert dash.json()["average_quiz_score"] == 100.0

    overview = client.get("/api/progress/overview", headers=auth_headers(token))
    assert overview.status_code == 200
    assert overview.json()["highest_score"] == 100.0

    insights = client.get("/api/progress/insights", headers=auth_headers(token))
    assert insights.status_code == 200
    assert insights.json()["based_on_attempts"] == 1
    assert "Strong start" in insights.json()["plan_summary"]


def _install_mock_quiz_ai(monkeypatch) -> dict[str, int]:
    """Mock quiz generation and short-answer grading while forbidding real Gemini calls."""
    calls = {"generate": 0, "grade": 0}

    def forbid_real_gemini(*args, **kwargs):
        raise AssertionError("Real Gemini API must not be invoked during unit tests")

    def fake_generate_quiz(**kwargs):
        calls["generate"] += 1
        return GeneratedQuizOutput(
            questions=[
                GeneratedQuestionItem(
                    question_type="multiple_choice",
                    question_text="What is 2 + 2?",
                    options=["3", "4", "5", "6"],
                    correct_answer="4",
                    explanation="2 plus 2 equals 4.",
                ),
                GeneratedQuestionItem(
                    question_type="true_false",
                    question_text="The Earth orbits the Sun.",
                    options=["True", "False"],
                    correct_answer="True",
                    explanation="Earth revolves around the Sun.",
                ),
                GeneratedQuestionItem(
                    question_type="short_answer",
                    question_text="Define photosynthesis briefly.",
                    options=None,
                    correct_answer="Plants convert light into chemical energy.",
                    explanation="Chlorophyll captures sunlight to synthesize glucose.",
                ),
            ]
        )

    def fake_grade_short_answer(**kwargs):
        calls["grade"] += 1
        return ShortAnswerGradeOutput(
            is_correct=True,
            feedback="Accurate explanation of photosynthesis.",
        )

    monkeypatch.setattr(ai_service, "_generate", forbid_real_gemini)
    monkeypatch.setattr(ai_service, "generate_quiz", fake_generate_quiz)
    monkeypatch.setattr(ai_service, "grade_short_answer", fake_grade_short_answer)
    return calls


def _sample_answers(assessment: dict, mc_answer: str = "4") -> list[dict]:
    return [
        {"question_id": assessment["questions"][0]["id"], "answer": mc_answer},
        {"question_id": assessment["questions"][1]["id"], "answer": "True"},
        {
            "question_id": assessment["questions"][2]["id"],
            "answer": "Plants convert sunlight into chemical energy.",
        },
    ]


def _create_assessment(
    client,
    token: str,
    *,
    is_exam: bool = False,
    subject: str = "Science",
    difficulty: str = "medium",
    duration_minutes: int = 15,
) -> dict:
    endpoint = "/api/exams/generate" if is_exam else "/api/quizzes/generate"
    payload = {
        "subject": subject,
        "difficulty": difficulty,
        "num_questions": 3,
        "question_types": ["multiple_choice", "true_false", "short_answer"],
    }
    if is_exam:
        payload["duration_minutes"] = duration_minutes
    res = client.post(endpoint, headers=auth_headers(token), json=payload)
    assert res.status_code == 201, res.text
    return res.json()


def _submit_url(assessment_id: int, *, is_exam: bool) -> str:
    resource = "exams" if is_exam else "quizzes"
    return f"/api/{resource}/{assessment_id}/submit"


def _assert_submission_rate_limit(client, monkeypatch, *, is_exam: bool) -> None:
    calls = _install_mock_quiz_ai(monkeypatch)
    monkeypatch.setattr(settings, "ai_rate_limit_per_minute", 3)

    tag = "exam" if is_exam else "quiz"
    token1, _ = register_and_login(client, email=f"{tag}_u1@example.com")
    token2, _ = register_and_login(client, email=f"{tag}_u2@example.com")

    assessment1 = _create_assessment(client, token1, is_exam=is_exam, subject="Physics")
    url1 = _submit_url(assessment1["id"], is_exam=is_exam)

    # Slots 2 and 3 of 3 succeed
    for _ in range(2):
        res = client.post(
            url1,
            headers=auth_headers(token1),
            json={"answers": _sample_answers(assessment1), "time_taken_seconds": 60},
        )
        assert res.status_code == 200, res.text
    assert calls["grade"] == 2

    # Slot 4 exceeds limit: returns 429 and does NOT invoke Gemini or save an attempt
    limited = client.post(
        url1,
        headers=auth_headers(token1),
        json={"answers": _sample_answers(assessment1), "time_taken_seconds": 60},
    )
    assert limited.status_code == 429
    assert "rate limit" in limited.json()["detail"].lower()
    assert calls["grade"] == 2

    history1 = client.get("/api/progress/history", headers=auth_headers(token1))
    assert history1.status_code == 200
    assert len(history1.json()) == 2

    # Independent authenticated user has a separate rate-limit bucket
    assessment2 = _create_assessment(client, token2, is_exam=is_exam, subject="Physics")
    res2 = client.post(
        _submit_url(assessment2["id"], is_exam=is_exam),
        headers=auth_headers(token2),
        json={"answers": _sample_answers(assessment2), "time_taken_seconds": 60},
    )
    assert res2.status_code == 200
    assert calls["grade"] == 3


def test_successful_quiz_and_exam_submission_grading(client, monkeypatch):
    calls = _install_mock_quiz_ai(monkeypatch)
    token, _ = register_and_login(client, email="grading@example.com")

    quiz = _create_assessment(client, token, is_exam=False)
    quiz_sub = client.post(
        _submit_url(quiz["id"], is_exam=False),
        headers=auth_headers(token),
        json={"answers": _sample_answers(quiz, mc_answer="3"), "time_taken_seconds": 90},
    )
    assert quiz_sub.status_code == 200, quiz_sub.text
    quiz_result = quiz_sub.json()
    assert quiz_result["is_exam"] is False
    assert quiz_result["correct_count"] == 2
    assert quiz_result["score"] == 66.7
    assert quiz_result["answers_detail"][0]["is_correct"] is False
    assert quiz_result["answers_detail"][1]["is_correct"] is True
    assert quiz_result["answers_detail"][2]["ai_evaluated"] is True
    assert calls["grade"] == 1

    exam = _create_assessment(client, token, is_exam=True, difficulty="hard")
    exam_sub = client.post(
        _submit_url(exam["id"], is_exam=True),
        headers=auth_headers(token),
        json={"answers": _sample_answers(exam), "time_taken_seconds": 180},
    )
    assert exam_sub.status_code == 200, exam_sub.text
    exam_result = exam_sub.json()
    assert exam_result["is_exam"] is True
    assert exam_result["correct_count"] == 3
    assert exam_result["score"] == 100.0
    assert exam_result["answers_detail"][0]["is_correct"] is True
    assert exam_result["answers_detail"][1]["is_correct"] is True
    assert exam_result["answers_detail"][2]["ai_evaluated"] is True
    assert calls["grade"] == 2

    attempt_res = client.get(
        f"/api/exams/attempts/{exam_result['attempt_id']}",
        headers=auth_headers(token),
    )
    assert attempt_res.status_code == 200
    assert attempt_res.json()["attempt_id"] == exam_result["attempt_id"]


def test_quiz_submission_rate_limit_blocks_gemini_and_isolates_users(client, monkeypatch):
    _assert_submission_rate_limit(client, monkeypatch, is_exam=False)


def test_exam_submission_rate_limit_blocks_gemini_and_isolates_users(client, monkeypatch):
    _assert_submission_rate_limit(client, monkeypatch, is_exam=True)


def test_submission_auth_and_ownership_checks_preserved(client, monkeypatch):
    calls = _install_mock_quiz_ai(monkeypatch)
    token1, _ = register_and_login(client, email="owner@example.com")
    token2, _ = register_and_login(client, email="other@example.com")

    quiz = _create_assessment(client, token1, is_exam=False, subject="Math", difficulty="easy")
    exam = _create_assessment(client, token1, is_exam=True, subject="Math", difficulty="easy")

    # Unauthenticated and invalid-token requests are rejected before rate limit or grading
    for is_exam, item_id in ((False, quiz["id"]), (True, exam["id"])):
        url = _submit_url(item_id, is_exam=is_exam)
        assert client.post(url, json={"answers": []}).status_code == 401
        assert client.post(url, headers=auth_headers("invalid.jwt.token"), json={"answers": []}).status_code == 401
        # Another user cannot submit someone else's quiz or exam
        assert (
            client.post(
                url,
                headers=auth_headers(token2),
                json={"answers": _sample_answers(exam if is_exam else quiz)},
            ).status_code
            == 404
        )

    assert calls["grade"] == 0

    # Owner's valid submissions still succeed after rejected probes
    assert (
        client.post(
            _submit_url(quiz["id"], is_exam=False),
            headers=auth_headers(token1),
            json={"answers": _sample_answers(quiz)},
        ).status_code
        == 200
    )
    assert (
        client.post(
            _submit_url(exam["id"], is_exam=True),
            headers=auth_headers(token1),
            json={"answers": _sample_answers(exam)},
        ).status_code
        == 200
    )
    assert calls["grade"] == 2
