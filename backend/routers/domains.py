from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

from database import get_db
from models import Domain, Certificate, Alert, User
from cert_detector import detect_cert, check_cert_status
from core.permissions import get_current_user, check_domain_access, require_admin

router = APIRouter()

# Pydantic 模型
class DomainCreate(BaseModel):
    domain: str

class DomainUpdate(BaseModel):
    domain: Optional[str] = None

class DomainResponse(BaseModel):
    id: int
    domain: str
    user_id: Optional[int]
    added_at: datetime
    last_checked_at: Optional[datetime]
    status: str
    
    class Config:
        from_attributes = True

class DomainWithOwnerResponse(BaseModel):
    id: int
    domain: str
    user_id: Optional[int]
    owner_username: Optional[str]
    added_at: datetime
    last_checked_at: Optional[datetime]
    status: str
    
    class Config:
        from_attributes = True

class CertDetectResponse(BaseModel):
    success: bool
    domain: str
    issuer: Optional[str]
    subject: Optional[str]
    valid_from: Optional[datetime]
    valid_to: Optional[datetime]
    serial_number: Optional[str]
    days_remaining: Optional[int]
    status: str
    error: Optional[str]

# API 端点
@router.post("/", response_model=DomainResponse, status_code=status.HTTP_201_CREATED)
def create_domain(
    domain: DomainCreate, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """添加域名（需要登录，域名将关联到当前用户）"""
    existing = db.query(Domain).filter(Domain.domain == domain.domain).first()
    if existing:
        raise HTTPException(status_code=400, detail="Domain already exists")
    
    new_domain = Domain(
        domain=domain.domain,
        user_id=current_user.id  # 关联到当前用户
    )
    db.add(new_domain)
    db.commit()
    db.refresh(new_domain)
    return new_domain

@router.get("/", response_model=List[DomainResponse])
def list_domains(
    skip: int = 0, 
    limit: int = 100, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """获取域名列表（普通用户只返回自己的，管理员返回全部）"""
    if current_user.role == "admin":
        # 管理员可以看到所有域名
        domains = db.query(Domain).offset(skip).limit(limit).all()
    else:
        # 普通用户只能看到自己的域名
        domains = db.query(Domain).filter(
            Domain.user_id == current_user.id
        ).offset(skip).limit(limit).all()
    return domains

@router.get("/all", response_model=List[DomainWithOwnerResponse])
def list_all_domains_admin(
    skip: int = 0, 
    limit: int = 100, 
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    """获取所有域名列表（仅管理员）"""
    domains = db.query(Domain).offset(skip).limit(limit).all()
    result = []
    for domain in domains:
        owner = db.query(User).filter(User.id == domain.user_id).first() if domain.user_id else None
        result.append(DomainWithOwnerResponse(
            id=domain.id,
            domain=domain.domain,
            user_id=domain.user_id,
            owner_username=owner.username if owner else None,
            added_at=domain.added_at,
            last_checked_at=domain.last_checked_at,
            status=domain.status
        ))
    return result

@router.get("/{domain_id}", response_model=DomainResponse)
def get_domain(
    domain_id: int, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """获取域名详情"""
    domain = check_domain_access(domain_id, current_user, db)
    return domain

@router.put("/{domain_id}", response_model=DomainResponse)
def update_domain(
    domain_id: int, 
    domain_update: DomainUpdate, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """更新域名"""
    domain = check_domain_access(domain_id, current_user, db)
    
    if domain_update.domain:
        # 检查新域名是否已存在
        existing = db.query(Domain).filter(
            Domain.domain == domain_update.domain,
            Domain.id != domain_id
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail="Domain already exists")
        domain.domain = domain_update.domain
    
    db.commit()
    db.refresh(domain)
    return domain

@router.delete("/{domain_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_domain(
    domain_id: int, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """删除域名"""
    domain = check_domain_access(domain_id, current_user, db)
    
    db.delete(domain)
    db.commit()
    return None

@router.post("/{domain_id}/detect")
def detect_domain_cert(
    domain_id: int, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """手动触发域名证书检测"""
    domain = check_domain_access(domain_id, current_user, db)
    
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
    
    db.commit()
    
    return cert_info

@router.get("/{domain_id}/certificates")
def get_domain_certificates(
    domain_id: int, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """获取域名的证书历史"""
    domain = check_domain_access(domain_id, current_user, db)
    
    certificates = db.query(Certificate).filter(
        Certificate.domain_id == domain_id
    ).order_by(Certificate.detected_at.desc()).all()
    
    return [
        {
            "id": cert.id,
            "issuer": cert.issuer,
            "subject": cert.subject,
            "valid_from": cert.valid_from,
            "valid_to": cert.valid_to,
            "serial_number": cert.serial_number,
            "detected_at": cert.detected_at
        }
        for cert in certificates
    ]

@router.get("/{domain_id}/alerts")
def get_domain_alerts(
    domain_id: int, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """获取域名的告警记录"""
    domain = check_domain_access(domain_id, current_user, db)
    
    alerts = db.query(Alert).filter(
        Alert.domain_id == domain_id
    ).order_by(Alert.sent_at.desc()).all()
    
    return [
        {
            "id": alert.id,
            "alert_type": alert.alert_type,
            "message": alert.message,
            "sent_at": alert.sent_at,
            "channel": alert.channel
        }
        for alert in alerts
    ]
