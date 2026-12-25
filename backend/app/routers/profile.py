from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.models import User
from app.schemas.schemas import ProfileUpdateRequest, UserPublic

router = APIRouter(prefix="/api/profile", tags=["Profile"])


@router.get("", response_model=UserPublic)
def get_profile(current_user: User = Depends(get_current_user)):
    return UserPublic.model_validate(current_user)


@router.put("", response_model=UserPublic)
def update_profile(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user = db.get(User, current_user.id)
    update_data = payload.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(user, key, value.strip() if isinstance(value, str) else value)
    db.commit()
    db.refresh(user)
    return UserPublic.model_validate(user)
