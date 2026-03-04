from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
import json

from database import get_db
from models import Settings
from core.permissions import require_admin

router = APIRouter()

class SettingsUpdate(BaseModel):
    warn_days: Optional[List[int]] = None
    email_enabled: Optional[bool] = None
    webhook_enabled: Optional[bool] = None
    webhook_url: Optional[str] = None
    webhook_type: Optional[str] = None
    # 新增：高级告警设置
    ssl_labs_alerts_enabled: Optional[bool] = None
    ssl_labs_grade_threshold: Optional[str] = None
    config_alerts_enabled: Optional[bool] = None
    chain_alerts_enabled: Optional[bool] = None
    health_alerts_enabled: Optional[bool] = None

class SettingsResponse(BaseModel):
    id: int
    warn_days: List[int]
    email_enabled: bool
    webhook_enabled: bool
    webhook_url: Optional[str]
    webhook_type: str
    # 新增字段
    ssl_labs_alerts_enabled: bool
    ssl_labs_grade_threshold: str
    config_alerts_enabled: bool
    chain_alerts_enabled: bool
    health_alerts_enabled: bool

@router.get("/", response_model=SettingsResponse)
def get_settings(db: Session = Depends(get_db)):
    """获取告警设置"""
    settings = db.query(Settings).first()
    if not settings:
        settings = Settings()
        db.add(settings)
        db.commit()
        db.refresh(settings)
    
    return {
        "id": settings.id,
        "warn_days": json.loads(settings.warn_days) if settings.warn_days else [30, 14, 7, 1],
        "email_enabled": settings.email_enabled,
        "webhook_enabled": settings.webhook_enabled,
        "webhook_url": settings.webhook_url,
        "webhook_type": settings.webhook_type,
        "ssl_labs_alerts_enabled": settings.ssl_labs_alerts_enabled,
        "ssl_labs_grade_threshold": settings.ssl_labs_grade_threshold,
        "config_alerts_enabled": settings.config_alerts_enabled,
        "chain_alerts_enabled": settings.chain_alerts_enabled,
        "health_alerts_enabled": settings.health_alerts_enabled
    }

@router.put("/", response_model=SettingsResponse)
def update_settings(settings_update: SettingsUpdate, db: Session = Depends(get_db)):
    """更新告警设置"""
    settings = db.query(Settings).first()
    if not settings:
        settings = Settings()
        db.add(settings)
    
    if settings_update.warn_days is not None:
        settings.warn_days = json.dumps(settings_update.warn_days)
    
    if settings_update.email_enabled is not None:
        settings.email_enabled = settings_update.email_enabled
    
    if settings_update.webhook_enabled is not None:
        settings.webhook_enabled = settings_update.webhook_enabled
    
    if settings_update.webhook_url is not None:
        settings.webhook_url = settings_update.webhook_url
    
    if settings_update.webhook_type is not None:
        settings.webhook_type = settings_update.webhook_type
    
    # 新增设置
    if settings_update.ssl_labs_alerts_enabled is not None:
        settings.ssl_labs_alerts_enabled = settings_update.ssl_labs_alerts_enabled
    
    if settings_update.ssl_labs_grade_threshold is not None:
        settings.ssl_labs_grade_threshold = settings_update.ssl_labs_grade_threshold
    
    if settings_update.config_alerts_enabled is not None:
        settings.config_alerts_enabled = settings_update.config_alerts_enabled
    
    if settings_update.chain_alerts_enabled is not None:
        settings.chain_alerts_enabled = settings_update.chain_alerts_enabled
    
    if settings_update.health_alerts_enabled is not None:
        settings.health_alerts_enabled = settings_update.health_alerts_enabled
    
    db.commit()
    db.refresh(settings)
    
    return {
        "id": settings.id,
        "warn_days": json.loads(settings.warn_days) if settings.warn_days else [30, 14, 7, 1],
        "email_enabled": settings.email_enabled,
        "webhook_enabled": settings.webhook_enabled,
        "webhook_url": settings.webhook_url,
        "webhook_type": settings.webhook_type,
        "ssl_labs_alerts_enabled": settings.ssl_labs_alerts_enabled,
        "ssl_labs_grade_threshold": settings.ssl_labs_grade_threshold,
        "config_alerts_enabled": settings.config_alerts_enabled,
        "chain_alerts_enabled": settings.chain_alerts_enabled,
        "health_alerts_enabled": settings.health_alerts_enabled
    }
