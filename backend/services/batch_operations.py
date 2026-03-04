import csv
import io
from typing import List, Dict, Any, Optional
from datetime import datetime
import logging

logger = logging.getLogger(__name__)


def parse_csv_domains(csv_content: str) -> List[str]:
    """
    解析 CSV 内容的域名列表
    
    Args:
        csv_content: CSV 内容
    
    Returns:
        list: 域名列表
    """
    domains = []
    reader = csv.reader(io.StringIO(csv_content))
    
    for row in reader:
        if not row:
            continue
        # 取第一列作为域名
        domain = row[0].strip()
        if domain and not domain.startswith("#"):
            # 简单清理域名
            domain = domain.replace("https://", "").replace("http://", "").split("/")[0]
            if domain:
                domains.append(domain)
    
    return domains


def export_domains_to_csv(domains: List[Dict[str, Any]]) -> str:
    """
    导出域名列表为 CSV 格式
    
    Args:
        domains: 域名列表（字典）
    
    Returns:
        str: CSV 内容
    """
    output = io.StringIO()
    writer = csv.writer(output)
    
    # 标题行
    writer.writerow([
        "domain", "status", "added_at", "last_checked_at", 
        "issuer", "valid_to", "days_remaining", "grade"
    ])
    
    # 数据行
    for domain in domains:
        writer.writerow([
            domain.get("domain", ""),
            domain.get("status", ""),
            domain.get("added_at", ""),
            domain.get("last_checked_at", ""),
            domain.get("issuer", ""),
            domain.get("valid_to", ""),
            domain.get("days_remaining", ""),
            domain.get("grade", "")
        ])
    
    return output.getvalue()


def export_certificates_to_csv(certificates: List[Dict[str, Any]]) -> str:
    """
    导出证书列表为 CSV 格式
    
    Args:
        certificates: 证书列表
    
    Returns:
        str: CSV 内容
    """
    output = io.StringIO()
    writer = csv.writer(output)
    
    # 标题行
    writer.writerow([
        "domain", "issuer", "subject", "valid_from", "valid_to",
        "serial_number", "sha256_fingerprint", "san", "key_algorithm",
        "key_length", "detected_at"
    ])
    
    # 数据行
    for cert in certificates:
        san = ",".join(cert.get("san", [])) if cert.get("san") else ""
        
        writer.writerow([
            cert.get("domain", ""),
            cert.get("issuer", ""),
            cert.get("subject", ""),
            cert.get("valid_from", ""),
            cert.get("valid_to", ""),
            cert.get("serial_number", ""),
            cert.get("sha256_fingerprint", ""),
            san,
            cert.get("key_algorithm", ""),
            cert.get("key_length", ""),
            cert.get("detected_at", "")
        ])
    
    return output.getvalue()


def batch_import_domains(csv_content: str, user_id: int, db) -> Dict[str, Any]:
    """
    批量导入域名
    
    Args:
        csv_content: CSV 内容
        user_id: 用户 ID
        db: 数据库会话
    
    Returns:
        dict: 导入结果
    """
    from models import Domain
    
    domains = parse_csv_domains(csv_content)
    
    results = {
        "total": len(domains),
        "success": 0,
        "failed": 0,
        "skipped": 0,
        "errors": []
    }
    
    for domain in domains:
        try:
            # 检查是否已存在
            existing = db.query(Domain).filter(Domain.domain == domain).first()
            if existing:
                results["skipped"] += 1
                results["errors"].append(f"{domain}: already exists")
                continue
            
            # 创建新域名
            new_domain = Domain(
                domain=domain,
                user_id=user_id,
                added_at=datetime.utcnow()
            )
            db.add(new_domain)
            results["success"] += 1
            
        except Exception as e:
            results["failed"] += 1
            results["errors"].append(f"{domain}: {str(e)}")
            logger.error(f"Error importing domain {domain}: {e}")
    
    db.commit()
    return results


def batch_delete_domains(domain_ids: List[int], db, current_user) -> Dict[str, Any]:
    """
    批量删除域名
    
    Args:
        domain_ids: 域名 ID 列表
        db: 数据库会话
        current_user: 当前用户
    
    Returns:
        dict: 删除结果
    """
    from models import Domain
    from core.permissions import check_domain_access
    
    results = {
        "total": len(domain_ids),
        "success": 0,
        "failed": 0,
        "errors": []
    }
    
    for domain_id in domain_ids:
        try:
            # 检查权限
            domain = check_domain_access(domain_id, current_user, db)
            db.delete(domain)
            results["success"] += 1
            
        except Exception as e:
            results["failed"] += 1
            results["errors"].append(f"domain_id {domain_id}: {str(e)}")
            logger.error(f"Error deleting domain {domain_id}: {e}")
    
    db.commit()
    return results


def batch_export_domains(domain_ids: Optional[List[int]], db, current_user) -> str:
    """
    批量导出域名
    
    Args:
        domain_ids: 域名 ID 列表（None 表示导出全部）
        db: 数据库会话
        current_user: 当前用户
    
    Returns:
        str: CSV 内容
    """
    from models import Domain, Certificate
    
    # 查询域名
    query = db.query(Domain)
    
    if current_user.role != "admin":
        query = query.filter(Domain.user_id == current_user.id)
    
    if domain_ids:
        query = query.filter(Domain.id.in_(domain_ids))
    
    domains = query.all()
    
    # 构建导出数据
    export_data = []
    for domain in domains:
        # 获取最新证书
        latest_cert = db.query(Certificate).filter(
            Certificate.domain_id == domain.id
        ).order_by(Certificate.detected_at.desc()).first()
        
        export_data.append({
            "domain": domain.domain,
            "status": domain.status,
            "added_at": domain.added_at.isoformat() if domain.added_at else "",
            "last_checked_at": domain.last_checked_at.isoformat() if domain.last_checked_at else "",
            "issuer": latest_cert.issuer if latest_cert else "",
            "valid_to": latest_cert.valid_to.isoformat() if latest_cert and latest_cert.valid_to else "",
            "days_remaining": (latest_cert.valid_to - datetime.utcnow()).days if latest_cert and latest_cert.valid_to else "",
            "grade": ""  # SSL Labs grade would need additional query
        })
    
    return export_domains_to_csv(export_data)


def batch_export_certificates(domain_ids: Optional[List[int]], db, current_user) -> str:
    """
    批量导出证书
    
    Args:
        domain_ids: 域名 ID 列表（None 表示导出全部）
        db: 数据库会话
        current: 当前用户
    
    Returns:
        str: CSV 内容
    """
    from models import Domain, Certificate
    
    # 查询域名
    query = db.query(Domain)
    
    if current_user.role != "admin":
        query = query.filter(Domain.user_id == current_user.id)
    
    if domain_ids:
        query = query.filter(Domain.id.in_(domain_ids))
    
    domains = query.all()
    domain_map = {d.id: d.domain for d in domains}
    
    # 查询证书
    cert_query = db.query(Certificate).filter(
        Certificate.domain_id.in_(domain_map.keys())
    )
    
    certificates = cert_query.all()
    
    # 构建导出数据
    export_data = []
    for cert in certificates:
        san = []
        if cert.san:
            try:
                import json
                san = json.loads(cert.san)
            except:
                pass
        
        export_data.append({
            "domain": domain_map.get(cert.domain_id, ""),
            "issuer": cert.issuer,
            "subject": cert.subject,
            "valid_from": cert.valid_from.isoformat() if cert.valid_from else "",
            "valid_to": cert.valid_to.isoformat() if cert.valid_to else "",
            "serial_number": cert.serial_number,
            "sha256_fingerprint": cert.sha256_fingerprint,
            "san": san,
            "key_algorithm": cert.key_algorithm,
            "key_length": cert.key_length,
            "detected_at": cert.detected_at.isoformat() if cert.detected_at else ""
        })
    
    return export_certificates_to_csv(export_data)
