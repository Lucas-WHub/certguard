import json
import logging
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
from sqlalchemy.orm import Session
from datetime import datetime

from database import SessionLocal
from models import Domain, Certificate, Settings
from cert_detector import detect_cert
from alert import AlertManager

logger = logging.getLogger(__name__)

scheduler = BackgroundScheduler()

def check_all_certs():
    """检查所有域名的证书"""
    logger.info("Starting scheduled certificate check...")
    db = SessionLocal()
    try:
        domains = db.query(Domain).all()
        settings = db.query(Settings).first()
        warn_days = json.loads(settings.warn_days) if settings and settings.warn_days else [30, 14, 7, 1]
        
        alert_manager = AlertManager(db)
        
        for domain in domains:
            logger.info(f"Checking certificate for {domain.domain}")
            cert_info = detect_cert(domain.domain)
            
            # 更新域名状态
            domain.last_checked_at = datetime.utcnow()
            domain.status = cert_info.get("status", "error")
            
            # 保存证书记录
            if cert_info["success"]:
                cert = Certificate(
                    domain_id=domain.id,
                    issuer=cert_info.get("issuer"),
                    subject=cert_info.get("subject"),
                    valid_from=cert_info.get("valid_from"),
                    valid_to=cert_info.get("valid_to"),
                    serial_number=cert_info.get("serial_number"),
                    detected_at=datetime.utcnow()
                )
                db.add(cert)
            
            # 处理告警
            if cert_info["success"]:
                alert_manager.process_alert(domain.domain, cert_info)
        
        db.commit()
        logger.info(f"Completed certificate check for {len(domains)} domains")
        
    except Exception as e:
        logger.error(f"Error during scheduled check: {e}")
        db.rollback()
    finally:
        db.close()

def start_scheduler():
    """启动定时任务"""
    # 每天凌晨 0 点执行
    trigger = CronTrigger(hour=0, minute=0)
    scheduler.add_job(check_all_certs, trigger, id="check_certs", replace_existing=True)
    scheduler.start()
    logger.info("Scheduler started - will check certificates daily at midnight")

def stop_scheduler():
    """停止定时任务"""
    scheduler.shutdown()
    logger.info("Scheduler stopped")

def get_scheduler_status():
    """获取定时任务状态"""
    jobs = scheduler.get_jobs()
    return {
        "running": scheduler.running,
        "jobs": [
            {
                "id": job.id,
                "next_run_time": str(job.next_run_time) if job.next_run_time else None
            }
            for job in jobs
        ]
    }
