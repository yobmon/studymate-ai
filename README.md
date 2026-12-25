# StudyMate AI

**StudyMate AI** is a full-stack, AI-powered educational platform built with **FastAPI**, **SQLAlchemy + PostgreSQL**, **Google Gemini AI (`google-genai`)**, **React (Vite)**, and **Tailwind CSS**.

## Features

- **Authentication & User Isolation**: Student registration, login, Argon2 password hashing, JWT authentication, protected routes, and profile/settings management.
- **AI Study Dashboard**: Real database metrics (uploaded materials, completed quizzes, average score, study sessions), learning progress chart, recent activities, and quick actions.
- **AI Chat Tutor**: Interactive academic tutor with conversation history, subject selection, optional PDF document grounding, and typing/loading indicators.
- **PDF Study Material Manager**: Upload PDFs (validated by extension, magic bytes, and size), extract text with `pypdf`, view extracted content, and delete documents.
- **AI PDF Summarizer**: Generates short summaries, detailed summaries, key points, chapter/section summaries, important definitions, and revision notes—using text chunking for long documents.
- **AI Quiz Generator**: Create custom Multiple Choice, True/False, and Short Answer quizzes from uploaded PDFs or topics, with answers hidden until submission.
- **Practice Examination System**: Timed practice exams with a live countdown timer, one-by-one or list view, answered/unanswered navigator, automatic objective grading, AI-assisted short-answer grading, and saved results.
- **Learning Progress Tracker**: Performance analytics by subject and difficulty, attempt history, and AI-powered learning insights and study plans based on real student data.

## Project Structure

```text
studymate-ai/
  backend/
    alembic/              # Database migrations
    app/
      core/               # Config, JWT/Argon2 security, rate limiter
      dependencies/       # Auth & rate-limit FastAPI dependencies
      models/             # SQLAlchemy ORM models
      routers/            # Auth, Dashboard, Documents, Summarizer, Tutor, Quizzes, Exams, Progress, Profile
      schemas/            # Pydantic request/response schemas
      services/           # OpenAI AI service, PDF extraction/chunking, Activity logger
      database.py
      main.py
    tests/                # Pytest test suite
    uploads/              # Uploaded PDF storage
    requirements.txt
    .env.example
  frontend/
    src/
      components/         # Sidebar, Navbar, StatCard, Charts, ExamTimer, etc.
      context/            # AuthContext, ToastContext
      layouts/            # DashboardLayout
      pages/              # 12 application pages
      services/           # Axios API client & endpoint wrappers
      test/               # Vitest + React Testing Library tests
      App.jsx
      main.jsx
    package.json
    .env.example
  docker-compose.yml
  README.md
```

## Environment Variables

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env` and set your PostgreSQL connection string and OpenAI API key:
- `DATABASE_URL=postgresql+psycopg://postgres:postgres@localhost:5432/studymate`
- `SECRET_KEY=<secure-random-secret>`
- `GEMINI_API_KEY=<your-gemini-api-key>`
- `GEMINI_MODEL=gemini-3.8-flash`
- `CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173`

### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env`:
- `VITE_API_BASE_URL=http://localhost:8000`

## Local Installation & Running

### 1. Start the Backend (FastAPI)
```bash
cd studymate-ai/backend
# Create and activate virtual environment if not already created
python -m venv .venv
# Windows: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```
- Interactive API Docs (Swagger UI): `http://localhost:8000/docs`

### 2. Start the Frontend (React + Vite)
```bash
cd studymate-ai/frontend
npm install
npm run dev
```
- Frontend App URL: `http://localhost:5173`

## Running Tests

### Backend (Pytest)
```bash
cd studymate-ai/backend
python -m pytest -v
```

### Frontend (Vitest + React Testing Library)
```bash
cd studymate-ai/frontend
npm test
```

## Docker Compose (Optional)
```bash
cd studymate-ai
docker-compose up --build
```
