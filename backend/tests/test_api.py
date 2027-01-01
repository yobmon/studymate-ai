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
        json={"study_goal": "Master Algorithms", "daily_target_minutes": 90, "ai_provider": "ollama"},
    )
    assert res.status_code == 200
    assert res.json()["study_goal"] == "Master Algorithms"
    assert res.json()["daily_target_minutes"] == 90
    assert res.json()["ai_provider"] == "ollama"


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
        lambda text, title, **kwargs: SummaryOutput(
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
        lambda perf, **kwargs: LearningInsightsOutput(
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


def test_playground_projects_chat_and_agent_modes(client, monkeypatch):
    token, _ = register_and_login(client, email="coder@example.com")

    # Listing projects auto-creates a starter project with index.html, styles.css, script.js
    projects = client.get("/api/playground/projects", headers=auth_headers(token))
    assert projects.status_code == 200
    project_id = projects.json()[0]["id"]

    detail = client.get(f"/api/playground/projects/{project_id}", headers=auth_headers(token))
    assert detail.status_code == 200
    paths = [f["path"] for f in detail.json()["files"]]
    assert "index.html" in paths
    assert "script.js" in paths

    # Create a new .json file and reject invalid extension
    bad_file = client.post(
        f"/api/playground/projects/{project_id}/files",
        headers=auth_headers(token),
        json={"path": "malware.exe", "content": "x"},
    )
    assert bad_file.status_code == 400

    good_file = client.post(
        f"/api/playground/projects/{project_id}/files",
        headers=auth_headers(token),
        json={"path": "data.json", "content": '{"ok": true}'},
    )
    assert good_file.status_code == 201

    # Mock AI service for Chat Mode and Agent Mode
    monkeypatch.setattr(
        ai_service,
        "_generate",
        lambda **kwargs: (
            '{"reply": "Use addEventListener to handle clicks.", "suggested_file": "script.js", "suggested_code": "console.log(1);"}'
            if "CHAT MODE" in kwargs["system_instruction"]
            else '{"explanation": "Created calculator.js and updated index.html.", "actions": [{"tool": "create_file", "path": "calculator.js", "content": "export const add = (a, b) => a + b;"}]}'
        ),
    )

    # Chat Mode must NOT modify files
    chat_res = client.post(
        f"/api/playground/projects/{project_id}/ai/chat",
        headers=auth_headers(token),
        json={"message": "How do clicks work?", "active_file_path": "script.js"},
    )
    assert chat_res.status_code == 200
    assert "addEventListener" in chat_res.json()["reply"]
    assert chat_res.json()["suggested_file"] == "script.js"

    # Agent Mode creates calculator.js and returns run_preview=True
    agent_res = client.post(
        f"/api/playground/projects/{project_id}/ai/agent",
        headers=auth_headers(token),
        json={"instruction": "Create calculator.js"},
    )
    assert agent_res.status_code == 200, agent_res.text
    adata = agent_res.json()
    assert "calculator.js" in adata["changed_files"]
    assert adata["run_preview"] is True
    assert any(f["path"] == "calculator.js" for f in adata["files"])

    # Create a Python project and verify main.py starter + .py file support
    py_proj = client.post(
        "/api/playground/projects",
        headers=auth_headers(token),
        json={"name": "Algorithms Lab", "language": "python"},
    )
    assert py_proj.status_code == 201, py_proj.text
    assert py_proj.json()["language"] == "python"
    assert any(f["path"] == "main.py" and f["language"] == "python" for f in py_proj.json()["files"])
