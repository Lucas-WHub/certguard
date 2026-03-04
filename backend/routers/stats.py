from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta

from database import get_db
from models import Domain, Certificate, Alert

router = APIRouter()

@router.get("/")
def get_stats(db: Session = Depends(get_db)):
    """获取统计数据"""
    # 域名统计
    total_domains = db.query(func.count(Domain.id)).scalar()
    normal_domains = db.query(func.count(Domain.id)).filter(Domain.status == "normal").scalar()
    warning_domains = db.query(func.count(Domain.id)).filter(Domain.status == "warning").scalar()
    expired_domains = db.query(func.count(Domain.id)).filter(Domain.status == "expired").scalar()
    
    # 今日检测
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    checked_today = db.query(func.count(Domain.id)).filter(
        Domain.last_checked_at >= today_start
    ).scalar()
    
    # 告警统计
    total_alerts = db.query(func.count(Alert.id)).scalar()
    alerts_today = db.query(func.count(Alert.id)).filter(
        Alert.sent_at >= today_start
    ).scalar()
    
    alerts_this_week = db.query(func.count(Alert.id)).filter(
        Alert.sent_at >= today_start - timedelta(days=7)
    ).scalar()
    
    # 最近告警
    recent_alerts = db.query(Alert).order_by(Alert.sent_at.desc()).limit(10).all()
    
    # 即将过期的域名（30天内）
    expiring_soon = []
    latest_certs = db.query(Certificate).order_by(
        Certificate.domain_id, Certificate.detected_at.desc()
    ).all()
    
    seen_domains = set()
    for cert in latest_certs:
        if cert.domain_id in seen_domains:
            continue
        seen_domains.add(cert.domain_id)
        
        if cert.valid_to:
            days_until = (cert.valid_to - datetime.utcnow()).days
            if 0 <= days_until <= 30:
                domain = db.query(Domain).filter(Domain.id == cert.domain_id).first()
                if domain:
                    expiring_soon.append({
                        "domain": domain.domain,
                        "days_remaining": days_until,
                        "valid_to": cert.valid_to.isoformat()
                    })
    
    expiring_soon.sort(key=lambda x: x["days_remaining"])
    
    return {
        "domains": {
            "total": total_domains,
            "normal": normal_domains,
            "warning": warning_domains,
            "expired": expired_domains
        },
        "checks": {
            "checked_today": checked_today
        },
        "alerts": {
            "total": total_alerts,
            "today": alerts_today,
            "this_week": alerts_this_week
        },
        "expiring_soon": expiring_soon[:10],
        "recent_alerts": [
            {
                "id": alert.id,
                "domain": alert.domain.domain if alert.domain else None,
                "alert_type": alert.alert_type,
                "sent_at": alert.sent_at.isoformat()
            }
            for alert in recent_alerts
        ]
    }

@router.get("/summary")
def get_summary(db: Session = Depends(get_db)):
    """获取简要统计"""
    total_domains = db.query(func.count(Domain.id)).scalar()
    warning_count = db.query(func.count(Domain.id)).filter(Domain.status == "warning").scalar()
    expired_count = db.query(func.count(Domain.id)).filter(Domain.status == "expired").scalar()
    
    return {
        "total_domains": total_domains,
        "warning_count": warning_count,
        "expired_count": expired_count,
        "health_score": round((total_domains - warning_count - expired_count) / total_domains * 100, 1) if total_domains > 0 else 100
    }
