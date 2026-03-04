from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
import json

from database import get_db
from models import Domain, Certificate, CertificateHistory, SSLLabsResult, HealthCheck, User
from cert_detector import detect_cert, detect_ssl_config, compare_certs, check_cert_status
from services.ssl_labs import analyze_ssl_labs
from services.health_check import check_domain_health
from services.batch_operations import (
    parse_csv_domains, export_domains_to_csv, export_certificates_to_csv,
    batch_import_domains, batch_delete_domains, batch_export_domains, batch_export_certificates
)
from core.permissions import get_current_user, check_domain_access, require_admin
from alert import AlertManager

router = APIRouter()

# ========== 证书检测增强 ==========

@router.get("/{domain}")
def get_cert(domain: str, port: int = Query(443)):
    """检测域名证书（增强版）"""
    cert_info = detect_cert(domain, port)
    
    # 如果成功，同时检测 SSL 配置
    if cert_info["success"]:
        ssl_config = detect_ssl_config(domain, port)
        cert_info["supported_tls_versions"] = ssl_config.get("supported_tls_versions", [])
        cert_info["supported_ciphers"] = ssl_config.get("supported_ciphers", [])
        cert_info["ocsp_status"] = ssl_config.get("ocsp_status")
        cert_info["ct_log_status"] = ssl_config.get("ct_log_status")
    
    return cert_info


@router.get("/{domain}/chain")
def get_cert_chain(domain: str, port: int = Query(443)):
    """获取证书链信息"""
    cert_info = detect_cert(domain, port)
    return {
        "success": cert_info["success"],
        "domain": domain,
        "cert_chain": cert_info.get("cert_chain", []),
        "error": cert_info.get("error")
    }


@router.get("/{domain}/fingerprint")
def get_cert_fingerprint(domain: str, port: int = Query(443)):
    """获取证书指纹"""
    cert_info = detect_cert(domain, port)
    return {
        "success": cert_info["success"],
        "domain": domain,
        "sha1_fingerprint": cert_info.get("sha1_fingerprint"),
        "sha256_fingerprint": cert_info.get("sha256_fingerprint"),
    }


@router.get("/{domain}/san")
def get_cert_san(domain: str, port: int = Query(443)):
    """获取主题备用名称 (SAN)"""
    cert_info = detect_cert(domain, port)
    return {
        "success": cert_info["success"],
        "domain": domain,
        "san": cert_info.get("san", []),
    }


@router.get("/{domain}/ssl-config")
def get_ssl_config(domain: str, port: int = Query(443)):
    """获取 SSL 配置信息"""
    ssl_config = detect_ssl_config(domain, port)
    return ssl_config


# ========== SSL Labs 集成 ==========

@router.get("/{domain}/ssl-labs")
def get_ssl_labs_analysis(domain: str, wait: bool = Query(False)):
    """
    获取 SSL Labs 分析结果
    
    Args:
        domain: 域名
        wait: 是否等待检测完成（耗时较长）
    """
    result = analyze_ssl_labs(domain, wait=wait)
    return result


@router.post("/{domain}/ssl-labs/save")
def save_ssl_labs_result(
    domain: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """保存 SSL Labs 检测结果到数据库"""
    # 获取域名
    domain_obj = db.query(Domain).filter(Domain.domain == domain).first()
    if not domain_obj:
        raise HTTPException(status_code=404, detail="Domain not found")
    
    # 获取 SSL Labs 结果
    ssl_labs_info = analyze_ssl_labs(domain, wait=False)
    
    if ssl_labs_info.get("success"):
        # 保存结果
        result = SSLLabsResult(
            domain_id=domain_obj.id,
            checked_at=datetime.utcnow(),
            grade=ssl_labs_info.get("grade"),
            score=ssl_labs_info.get("score"),
            certificate_score=ssl_labs_info.get("certificate_score"),
            protocol_support_score=ssl_labs_info.get("protocol_support_score"),
            key_exchange_score=ssl_labs_info.get("key_exchange_score"),
            cipher_suite_score=ssl_labs_info.get("cipher_suite_score"),
            protocols=json.dumps(ssl_labs_info.get("protocols", [])),
            ciphers=json.dumps(ssl_labs_info.get("ciphers", [])),
            details=json.dumps(ssl_labs_info.get("warnings", []))
        )
        db.add(result)
        db.commit()
        
        # 触发告警检查
        alert_manager = AlertManager(db)
        alert_manager.process_ssl_labs_alert(domain, ssl_labs_info)
        
        return {"success": True, "data": ssl_labs_info}
    
    return {"success": False, "message": ssl_labs_info.get("message")}


@router.get("/{domain}/ssl-labs/history")
def get_ssl_labs_history(
    domain_id: int,
    skip: int = 0,
    limit: int = 10,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """获取 SSL Labs 检测历史"""
    domain = check_domain_access(domain_id, current_user, db)
    
    results = db.query(SSLLabsResult).filter(
        SSLLabsResult.domain_id == domain_id
    ).order_by(SSLLabsResult.checked_at.desc()).offset(skip).limit(limit).all()
    
    return [
        {
            "id": r.id,
            "grade": r.grade,
            "score": r.score,
            "certificate_score": r.certificate_score,
            "protocol_support_score": r.protocol_support_score,
            "key_exchange_score": r.key_exchange_score,
            "cipher_suite_score": r.cipher_suite_score,
            "checked_at": r.checked_at
        }
        for r in results
    ]


# ========== 健康检测 ==========

@router.get("/{domain}/health")
def get_domain_health(domain: str):
    """获取域名健康状态"""
    health_info = check_domain_health(domain)
    return health_info


@router.post("/{domain}/health/save")
def save_health_check(
    domain: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """保存健康检测结果"""
    # 获取域名
    domain_obj = db.query(Domain).filter(Domain.domain == domain).first()
    if not domain_obj:
        raise HTTPException(status_code=404, detail="Domain not found")
    
    # 执行健康检查
    health_info = check_domain_health(domain)
    
    if health_info.get("success"):
        # 保存结果
        health = HealthCheck(
            domain_id=domain_obj.id,
            checked_at=datetime.utcnow(),
            http_status=health_info.get("http_status"),
            http_redirects=json.dumps(health_info.get("http_redirects", [])),
            final_url=health_info.get("final_url"),
            hsts_enabled=health_info.get("hsts_enabled"),
            hsts_max_age=health_info.get("hsts_max_age"),
            hsts_subdomains=health_info.get("hsts_subdomains"),
            hsts_preload=health_info.get("hsts_preload"),
            response_time_ms=health_info.get("response_time_ms")
        )
        db.add(health)
        db.commit()
        
        # 触发告警检查
        alert_manager = AlertManager(db)
        alert_manager.process_health_alert(domain, health_info)
        
        return {"success": True, "data": health_info}
    
    return {"success": False, "error": health_info.get("error")}


@router.get("/{domain}/health/history")
def get_health_history(
    domain_id: int,
    skip: int = 0,
    limit: int = 10,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """获取健康检测历史"""
    domain = check_domain_access(domain_id, current_user, db)
    
    results = db.query(HealthCheck).filter(
        HealthCheck.domain_id == domain_id
    ).order_by(HealthCheck.checked_at.desc()).offset(skip).limit(limit).all()
    
    return [
        {
            "id": r.id,
            "http_status": r.http_status,
            "http_redirects": json.loads(r.http_redirects) if r.http_redirects else [],
            "final_url": r.final_url,
            "hsts_enabled": r.hsts_enabled,
            "hsts_max_age": r.hsts_max_age,
            "hsts_subdomains": r.hsts_subdomains,
            "hsts_preload": r.hsts_preload,
            "response_time_ms": r.response_time_ms,
            "checked_at": r.checked_at
        }
        for r in results
    ]


# ========== 批量操作 ==========

@router.post("/batch")
def batch_detect(domains: List[str], db: Session = Depends(get_db)):
    """批量检测域名证书（增强版）"""
    results = []
    for domain in domains:
        cert_info = detect_cert(domain)
        
        # 检查数据库中是否存在该域名
        domain_obj = db.query(Domain).filter(Domain.domain == domain).first()
        
        if cert_info["success"] and domain_obj:
            # 更新域名状态
            domain_obj.last_checked_at = datetime.utcnow()
            domain_obj.status = cert_info.get("status", "error")
            
            # 获取旧证书信息用于对比
            old_cert = db.query(Certificate).filter(
                Certificate.domain_id == domain_obj.id
            ).order_by(Certificate.detected_at.desc()).first()
            
            old_cert_dict = None
            if old_cert:
                old_cert_dict = {
                    "issuer": old_cert.issuer,
                    "subject": old_cert.subject,
                    "serial_number": old_cert.serial_number,
                    "sha1_fingerprint": old_cert.sha1_fingerprint,
                    "sha256_fingerprint": old_cert.sha256_fingerprint,
                    "san": json.loads(old_cert.san) if old_cert.san else [],
                    "cert_chain": json.loads(old_cert.cert_chain) if old_cert.cert_chain else []
                }
            
            # 保存证书记录（增强版）
            cert = Certificate(
                domain_id=domain_obj.id,
                issuer=cert_info.get("issuer"),
                subject=cert_info.get("subject"),
                valid_from=cert_info.get("valid_from"),
                valid_to=cert_info.get("valid_to"),
                serial_number=cert_info.get("serial_number"),
                detected_at=datetime.utcnow(),
                cert_chain=json.dumps(cert_info.get("cert_chain", [])),
                sha1_fingerprint=cert_info.get("sha1_fingerprint"),
                sha256_fingerprint=cert_info.get("sha256_fingerprint"),
                san=json.dumps(cert_info.get("san", [])),
                key_algorithm=cert_info.get("key_algorithm"),
                key_length=cert_info.get("key_length"),
                signature_algorithm=cert_info.get("signature_algorithm"),
                supported_tls_versions=json.dumps(cert_info.get("supported_tls_versions", [])),
                supported_ciphers=json.dumps(cert_info.get("supported_ciphers", [])),
                ocsp_status=cert_info.get("ocsp_status"),
                ct_log_status=cert_info.get("ct_log_status")
            )
            db.add(cert)
            
            # 保存历史版本
            changes = []
            if old_cert_dict:
                changes = compare_certs(old_cert_dict, cert_info)
            
            history = CertificateHistory(
                domain_id=domain_obj.id,
                detected_at=datetime.utcnow(),
                issuer=cert_info.get("issuer"),
                subject=cert_info.get("subject"),
                valid_from=cert_info.get("valid_from"),
                valid_to=cert_info.get("valid_to"),
                serial_number=cert_info.get("serial_number"),
                sha1_fingerprint=cert_info.get("sha1_fingerprint"),
                sha256_fingerprint=cert_info.get("sha256_fingerprint"),
                san=json.dumps(cert_info.get("san", [])),
                changes=json.dumps(changes) if changes else None
            )
            db.add(history)
            
            # 如果有变更，触发告警
            if changes:
                alert_manager = AlertManager(db)
                alert_manager.create_alert(
                    domain_obj.id,
                    "cert_changed",
                    f"证书变更: {', '.join(changes)}",
                    "webhook",
                    "info"
                )
            
            # 同时检测 SSL 配置并告警
            ssl_config = detect_ssl_config(domain)
            if ssl_config.get("success"):
                alert_manager = AlertManager(db)
                alert_manager.process_config_alert(domain, ssl_config)
            
            # 处理证书过期告警
            alert_manager = AlertManager(db)
            alert_manager.process_alert(domain, cert_info)
        
        results.append(cert_info)
    
    db.commit()
    
    return {
        "total": len(results),
        "success_count": sum(1 for r in results if r["success"]),
        "failed_count": sum(1 for r in results if not r["success"]),
        "results": results
    }


# ========== 批量导入/导出 ==========

@router.post("/batch/import")
def import_domains(
    csv_content: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """批量导入域名"""
    result = batch_import_domains(csv_content, current_user.id, db)
    return result


@router.post("/batch/export/domains")
def export_domains(
    domain_ids: Optional[List[int]] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """批量导出域名"""
    csv_content = batch_export_domains(domain_ids, db, current_user)
    return {
        "content": csv_content,
        "content_type": "text/csv",
        "filename": f"certguard_domains_{datetime.utcnow().strftime('%Y%m%d')}.csv"
    }


@router.post("/batch/export/certificates")
def export_certificates(
    domain_ids: Optional[List[int]] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """批量导出证书"""
    csv_content = batch_export_certificates(domain_ids, db, current_user)
    return {
        "content": csv_content,
        "content_type": "text/csv",
        "filename": f"certguard_certificates_{datetime.utcnow().strftime('%Y%m%d')}.csv"
    }


@router.post("/batch/delete")
def batch_delete(
    domain_ids: List[int],
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """批量删除域名"""
    if current_user.role != "admin":
        # 非管理员只能删除自己的域名
        for domain_id in domain_ids:
            check_domain_access(domain_id, current_user, db)
    
    result = batch_delete_domains(domain_ids, db, current_user)
    return result


# ========== 证书历史 ==========

@router.get("/{domain}/history")
def get_cert_history(
    domain_id: int,
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """获取证书历史"""
    domain = check_domain_access(domain_id, current_user, db)
    
    history = db.query(CertificateHistory).filter(
        CertificateHistory.domain_id == domain_id
    ).order_by(CertificateHistory.detected_at.desc()).offset(skip).limit(limit).all()
    
    return [
        {
            "id": h.id,
            "issuer": h.issuer,
            "subject": h.subject,
            "valid_from": h.valid_from,
            "valid_to": h.valid_to,
            "serial_number": h.serial_number,
            "sha1_fingerprint": h.sha1_fingerprint,
            "sha256_fingerprint": h.sha256_fingerprint,
            "san": json.loads(h.san) if h.san else [],
            "changes": json.loads(h.changes) if h.changes else [],
            "detected_at": h.detected_at
        }
        for h in history
    ]


@router.get("/{domain}/history/{history_id}/compare")
def compare_cert_history(
    domain_id: int,
    history_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """对比证书历史版本"""
    domain = check_domain_access(domain_id, current_user, db)
    
    # 获取要对比的历史记录
    target_history = db.query(CertificateHistory).filter(
        CertificateHistory.id == history_id,
        CertificateHistory.domain_id == domain_id
    ).first()
    
    if not target_history:
        raise HTTPException(status_code=404, detail="History not found")
    
    # 获取前一个版本
    previous_history = db.query(CertificateHistory).filter(
        CertificateHistory.domain_id == domain_id,
        CertificateHistory.detected_at < target_history.detected_at
    ).order_by(CertificateHistory.detected_at.desc()).first()
    
    if not previous_history:
        return {
            "message": "No previous version to compare",
            "current": {
                "issuer": target_history.issuer,
                "subject": target_history.subject,
                "serial_number": target_history.serial_number,
                "sha256_fingerprint": target_history.sha256_fingerprint,
                "san": json.loads(target_history.san) if target_history.san else [],
                "detected_at": target_history.detected_at
            }
        }
    
    # 构建对比数据
    old_cert = {
        "issuer": previous_history.issuer,
        "subject": previous_history.subject,
        "serial_number": previous_history.serial_number,
        "sha1_fingerprint": previous_history.sha1_fingerprint,
        "sha256_fingerprint": previous_history.sha256_fingerprint,
        "san": json.loads(previous_history.san) if previous_history.san else [],
    }
    
    new_cert = {
        "issuer": target_history.issuer,
        "subject": target_history.subject,
        "serial_number": target_history.serial_number,
        "sha1_fingerprint": target_history.sha1_fingerprint,
        "sha256_fingerprint": target_history.sha256_fingerprint,
        "san": json.loads(target_history.san) if target_history.san else [],
    }
    
    changes = compare_certs(old_cert, new_cert)
    
    return {
        "changes": changes,
        "previous": {
            "detected_at": previous_history.detected_at,
            **old_cert
        },
        "current": {
            "detected_at": target_history.detected_at,
            **new_cert
        }
    }


# ========== 原有的端点 ==========

@router.post("/check")
def check_cert(domain: str, db: Session = Depends(get_db)):
    """检查证书状态（带告警判断）"""
    cert_status = check_cert_status(domain)
    return cert_status
