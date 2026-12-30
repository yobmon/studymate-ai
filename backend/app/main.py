from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.database import Base, engine
import app.models  # noqa: F401
from app.routers import auth, dashboard, documents, exams, playground, profile, progress, quizzes, summarizer, tutor


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title=settings.app_name,
    description="AI-powered educational platform with PDF summarization, AI tutoring, quizzes, practice exams, and learning analytics.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(dashboard.router)
app.include_router(documents.router)
app.include_router(summarizer.router)
app.include_router(tutor.router)
app.include_router(quizzes.router)
app.include_router(exams.router)
app.include_router(progress.router)
app.include_router(playground.router)


@app.get("/api/health", tags=["Health"])
def health_check():
    return {"status": "ok", "app": settings.app_name}
