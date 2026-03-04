from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime, timedelta

from database import get_db
from models import Alert, Domain

router = APIRouter()

class WebhookTestRequest(BaseModel):
    webhook_url: str
    webhook_type: str = "dingtalk"
    message: Optional[str] = "Test message from CertGuard"

@router.get("/")
def list_alerts(
    skip: int = 0, 
    limit: int = 100, 
    domain_id: Optional[int] = None,
    hours: Optional[int] = None,
    db: Session = Depends(get_db)):
    """获取告警记录"""
    query = db.query(Alert)
    
    if domain_id:
        query = query.filter(Alert.domain_id == domain_id)
    
    if hours:
        cutoff = datetime.utcnow() - timedelta(hours=hours)
        query = query.filter(Alert.sent_at > cutoff)
    
    alerts = query.order_by(Alert.sent_at.desc()).offset(skip).limit(limit).all()
    
    return [
        {
            "id": alert.id,
            "domain": alert.domain.domain if alert.domain else None,
            "domain_id": alert.domain_id,
            "alert_type": alert.alert_type,
            "message": alert.message,
            "sent_at": alert.sent_at,
            "channel": alert.channel
        }
        for alert in alerts
    ]

@router.get("/{alert_id}")
def get_alert(alert_id: int, db: Session = Depends(get_db)):
    """获取告警详情"""
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    
    return {
        "id": alert.id,
        "domain": alert.domain.domain if alert.domain else None,
        "domain_id": alert.domain_id,
        "alert_type": alert.alert_type,
        "message": alert.message,
        "sent_at": alert.sent_at,
        "channel": alert.channel
    }

@router.post("/webhook/test")
def test_webhook(request: WebhookTestRequest, db: Session = Depends(get_db)):
    """测试 Webhook"""
    from alert import AlertManager
    
    alert_manager = AlertManager(db)
    
    # 使用测试域名和天数
    success = alert_manager.send_webhook_alert(
        request.webhook_url,
        request.webhook_type,
        "example.com",
        30,
        "test"
    )
    
    if success:
        return {"success": True, "message": "Webhook test successful"}
    else:
        return {"success": False, "message": "Webhook test failed"}

@router.delete("/{alert_id}")
def delete_alert(alert_id: int, db: Session = Depends(get_db)):
    """删除告警记录"""
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    
    db.delete(alert)
    db.commit()
    return {"success": True}
