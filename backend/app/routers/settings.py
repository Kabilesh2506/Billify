from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Setting, User
from app.schemas import SettingOut, SettingBase
from app.auth import get_current_user, get_admin_user

router = APIRouter(prefix="/settings", tags=["Settings"])

@router.get("/", response_model=SettingOut)
def get_settings(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    setting = db.query(Setting).first()
    if not setting:
        # Seed settings on-the-fly if not found
        setting = Setting(id=1)
        db.add(setting)
        db.commit()
        db.refresh(setting)
    return setting

@router.put("/", response_model=SettingOut)
def update_settings(
    setting_in: SettingBase,
    db: Session = Depends(get_db),
    admin_user: User = Depends(get_admin_user)
):
    setting = db.query(Setting).first()
    if not setting:
        setting = Setting(id=1)
        db.add(setting)
        
    for key, val in setting_in.model_dump().items():
        setattr(setting, key, val)
        
    db.commit()
    db.refresh(setting)
    return setting
