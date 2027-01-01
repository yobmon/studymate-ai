from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies.auth import get_current_user, rate_limit_ai
from app.models.models import PlaygroundFile, PlaygroundProject, User
from app.schemas.schemas import (
    PlaygroundAgentRequest,
    PlaygroundAgentResponse,
    PlaygroundChatRequest,
    PlaygroundChatResponse,
    PlaygroundFileCreate,
    PlaygroundFileOut,
    PlaygroundFileUpdate,
    PlaygroundProjectCreate,
    PlaygroundProjectDetail,
    PlaygroundProjectSummary,
    PlaygroundProjectUpdate,
)
from app.services.playground_service import (
    PYTHON_STARTER_FILES,
    STARTER_FILES,
    detect_language,
    run_playground_agent,
    run_playground_chat,
    validate_file_path,
)

router = APIRouter(prefix="/api/playground", tags=["Coding Playground"])


def _get_user_project(db: Session, project_id: int, user_id: int) -> PlaygroundProject:
    project = db.scalar(
        select(PlaygroundProject).where(
            PlaygroundProject.id == project_id,
            PlaygroundProject.user_id == user_id,
        )
    )
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")
    return project


def _to_summary(project: PlaygroundProject) -> PlaygroundProjectSummary:
    return PlaygroundProjectSummary(
        id=project.id,
        name=project.name,
        description=project.description,
        language=project.language,
        file_count=len(project.files),
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


def _create_project_with_starter(
    db: Session,
    user: User,
    name: str,
    description: str | None = None,
    language: str = "web",
) -> PlaygroundProject:
    project = PlaygroundProject(
        user_id=user.id,
        name=name.strip(),
        description=description,
        language=language,
    )
    db.add(project)
    db.flush()

    starter = PYTHON_STARTER_FILES if language == "python" else STARTER_FILES
    for path, lang, content in starter:
        db.add(
            PlaygroundFile(
                project_id=project.id,
                path=path,
                language=lang,
                content=content,
            )
        )
    db.commit()
    db.refresh(project)
    return project


@router.get("/projects", response_model=list[PlaygroundProjectSummary])
def list_projects(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    projects = db.scalars(
        select(PlaygroundProject)
        .where(PlaygroundProject.user_id == current_user.id)
        .order_by(desc(PlaygroundProject.updated_at))
    ).all()
    if not projects:
        starter = _create_project_with_starter(
            db,
            current_user,
            name="Starter Web App",
            description="Interactive HTML, CSS, and JavaScript starter project",
        )
        projects = [starter]
    return [_to_summary(p) for p in projects]


@router.post("/projects", response_model=PlaygroundProjectDetail, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: PlaygroundProjectCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = _create_project_with_starter(
        db,
        current_user,
        name=payload.name,
        description=payload.description,
        language=payload.language,
    )
    return PlaygroundProjectDetail.model_validate(project, from_attributes=True)


@router.get("/projects/{project_id}", response_model=PlaygroundProjectDetail)
def get_project(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = _get_user_project(db, project_id, current_user.id)
    return PlaygroundProjectDetail.model_validate(project, from_attributes=True)


@router.put("/projects/{project_id}", response_model=PlaygroundProjectSummary)
def update_project(
    project_id: int,
    payload: PlaygroundProjectUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = _get_user_project(db, project_id, current_user.id)
    if payload.name is not None:
        project.name = payload.name.strip()
    if payload.description is not None:
        project.description = payload.description.strip()
    db.commit()
    db.refresh(project)
    return _to_summary(project)


@router.delete("/projects/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = _get_user_project(db, project_id, current_user.id)
    db.delete(project)
    db.commit()
    return None


@router.post("/projects/{project_id}/files", response_model=PlaygroundFileOut, status_code=status.HTTP_201_CREATED)
def create_file(
    project_id: int,
    payload: PlaygroundFileCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = _get_user_project(db, project_id, current_user.id)
    safe_path = validate_file_path(payload.path)
    existing = db.scalar(
        select(PlaygroundFile).where(
            PlaygroundFile.project_id == project.id,
            PlaygroundFile.path == safe_path,
        )
    )
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="File already exists.")

    new_file = PlaygroundFile(
        project_id=project.id,
        path=safe_path,
        language=detect_language(safe_path),
        content=payload.content,
    )
    db.add(new_file)
    db.commit()
    db.refresh(new_file)
    return PlaygroundFileOut.model_validate(new_file)


@router.put("/projects/{project_id}/files/{file_id}", response_model=PlaygroundFileOut)
def update_file(
    project_id: int,
    file_id: int,
    payload: PlaygroundFileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = _get_user_project(db, project_id, current_user.id)
    file_obj = db.scalar(
        select(PlaygroundFile).where(
            PlaygroundFile.id == file_id,
            PlaygroundFile.project_id == project.id,
        )
    )
    if not file_obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found.")

    if payload.path is not None:
        safe_path = validate_file_path(payload.path)
        dup = db.scalar(
            select(PlaygroundFile).where(
                PlaygroundFile.project_id == project.id,
                PlaygroundFile.path == safe_path,
                PlaygroundFile.id != file_obj.id,
            )
        )
        if dup:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Another file uses that path.")
        file_obj.path = safe_path
        file_obj.language = detect_language(safe_path)

    if payload.content is not None:
        file_obj.content = payload.content

    db.commit()
    db.refresh(file_obj)
    return PlaygroundFileOut.model_validate(file_obj)


@router.delete("/projects/{project_id}/files/{file_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_file(
    project_id: int,
    file_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    project = _get_user_project(db, project_id, current_user.id)
    file_obj = db.scalar(
        select(PlaygroundFile).where(
            PlaygroundFile.id == file_id,
            PlaygroundFile.project_id == project.id,
        )
    )
    if not file_obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found.")
    db.delete(file_obj)
    db.commit()
    return None


@router.post("/projects/{project_id}/ai/chat", response_model=PlaygroundChatResponse)
def playground_ai_chat(
    project_id: int,
    payload: PlaygroundChatRequest,
    current_user: User = Depends(rate_limit_ai),
    db: Session = Depends(get_db),
):
    project = _get_user_project(db, project_id, current_user.id)
    provider = payload.ai_provider or current_user.ai_provider
    return run_playground_chat(
        project=project,
        message=payload.message,
        active_file_path=payload.active_file_path,
        console_errors=payload.console_errors,
        history=[m.model_dump() for m in payload.history],
        provider=provider,
    )


@router.post("/projects/{project_id}/ai/agent", response_model=PlaygroundAgentResponse)
def playground_ai_agent(
    project_id: int,
    payload: PlaygroundAgentRequest,
    current_user: User = Depends(rate_limit_ai),
    db: Session = Depends(get_db),
):
    project = _get_user_project(db, project_id, current_user.id)
    provider = payload.ai_provider or current_user.ai_provider
    return run_playground_agent(
        db=db,
        project=project,
        instruction=payload.instruction,
        active_file_path=payload.active_file_path,
        console_errors=payload.console_errors,
        provider=provider,
    )
