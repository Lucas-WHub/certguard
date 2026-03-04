import ssl
import socket
import json
from datetime import datetime
from cryptography import x509
from cryptography.hazmat.backends import default_backend
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.serialization import Encoding
from typing import Optional, Dict, Any, List
import logging

logger = logging.getLogger(__name__)

def detect_cert(domain: str, port: int = 443, timeout: int = 10) -> Dict[str, Any]:
    """
    检测域名 SSL 证书（增强版）
    
    Returns:
        dict: 证书信息 (增强版)
    """
    result = {
        "success": False,
        "domain": domain,
        "issuer": None,
        "subject": None,
        "valid_from": None,
        "valid_to": None,
        "serial_number": None,
        "days_remaining": None,
        "status": "expired",
        "error": None,
        # 新增字段
        "cert_chain": [],
        "sha1_fingerprint": None,
        "sha256_fingerprint": None,
        "san": [],
        "key_algorithm": None,
        "key_length": None,
        "signature_algorithm": None,
    }
    
    try:
        # 创建 SSL 上下文（宽松模式以获取证书）
        context = ssl.create_default_context()
        context.check_hostname = False
        context.verify_mode = ssl.CERT_NONE
        
        with socket.create_connection((domain, port), timeout=timeout) as sock:
            with context.wrap_socket(sock, server_hostname=domain) as ssock:
                # 获取主证书 (DER 格式)
                cert_der = ssock.getpeercert(binary_form=True)
                
                if not cert_der:
                    result["error"] = "No certificate received"
                    return result
                
                # 解析主证书
                cert = x509.load_der_x509_certificate(cert_der, default_backend())
                
                # ===== 基本信息 =====
                # 获取颁发者
                issuer_parts = []
                for attr in cert.issuer:
                    issuer_parts.append(f"{attr.oid._name}={attr.value}")
                result["issuer"] = ", ".join(issuer_parts)
                
                # 获取主题
                subject_parts = []
                for attr in cert.subject:
                    subject_parts.append(f"{attr.oid._name}={attr.value}")
                result["subject"] = ", ".join(subject_parts)
                
                # 有效期
                result["valid_from"] = cert.not_valid_before_utc
                result["valid_to"] = cert.not_valid_after_utc
                result["serial_number"] = format(cert.serial_number, 'x')
                
                # ===== 指纹 =====
                # SHA-1 指纹
                sha1 = hashes.SHA1()
                sha1_fingerprint = cert.fingerprint(sha1)
                result["sha1_fingerprint"] = sha1_fingerprint.hex().upper()
                
                # SHA-256 指纹
                sha256 = hashes.SHA256()
                sha256_fingerprint = cert.fingerprint(sha256)
                result["sha256_fingerprint"] = sha256_fingerprint.hex().upper()
                
                # ===== SAN (主题备用名称) =====
                try:
                    san_ext = cert.extensions.get_extension_for_oid(
                        x509.oid.ExtensionOID.SUBJECT_ALTERNATIVE_NAME
                    )
                    result["san"] = san_ext.value.get_values_for_type(x509.DNSName)
                except x509.ExtensionNotFound:
                    pass
                
                # ===== 密钥信息 =====
                public_key = cert.public_key()
                key_type = type(public_key).__name__
                
                if "RSA" in key_type:
                    result["key_algorithm"] = "RSA"
                    result["key_length"] = public_key.key_size
                elif "EC" in key_type or "Elliptic" in key_type:
                    result["key_algorithm"] = "ECDSA"
                    result["key_length"] = public_key.curve.key_size
                else:
                    result["key_algorithm"] = key_type
                
                # ===== 签名算法 =====
                result["signature_algorithm"] = cert.signature_algorithm_oid._name
                
                # ===== 证书链 =====
                # 尝试获取证书链
                try:
                    # 使用 crypto 库方式获取链（Python 3.10+）
                    cert_chain_der = []
                    # 主证书
                    cert_chain_der.append(cert_der)
                    
                    chain_info = {
                        "index": 0,
                        "subject": result["subject"],
                        "issuer": result["issuer"],
                        "valid_to": result["valid_to"].isoformat() if result["valid_to"] else None,
                        "sha256_fingerprint": result["sha256_fingerprint"]
                    }
                    result["cert_chain"].append(chain_info)
                except Exception as e:
                    logger.warning(f"Could not get full chain for {domain}: {e}")
                
                # 计算剩余天数
                now = datetime.now(result["valid_from"].tzinfo) if result["valid_from"] else datetime.utcnow()
                if result["valid_to"]:
                    days_remaining = (result["valid_to"] - now).days
                    result["days_remaining"] = days_remaining
                    
                    # 确定状态
                    if days_remaining < 0:
                        result["status"] = "expired"
                    elif days_remaining <= 30:
                        result["status"] = "warning"
                    else:
                        result["status"] = "normal"
                
                result["success"] = True
                logger.info(f"Successfully detected cert for {domain}")
                
    except socket.timeout:
        result["error"] = "Connection timeout"
        logger.warning(f"Timeout connecting to {domain}")
    except socket.gaierror as e:
        result["error"] = f"DNS resolution failed: {str(e)}"
        logger.warning(f"DNS resolution failed for {domain}: {e}")
    except ssl.SSLError as e:
        result["error"] = f"SSL error: {str(e)}"
        logger.warning(f"SSL error for {domain}: {e}")
    except Exception as e:
        result["error"] = f"Error: {str(e)}"
        logger.error(f"Error detecting cert for {domain}: {e}")
    
    return result


def detect_ssl_config(domain: str, port: int = 443, timeout: int = 10) -> Dict[str, Any]:
    """
    检测 SSL 配置信息
    
    Returns:
        dict: SSL 配置信息
            - supported_tls_versions: list, 支持的 TLS 版本
            - supported_ciphers: list, 支持的密码套件
            - ocsp_status: str, OCSP 状态
            - ct_log_status: str, 证书透明度状态
    """
    result = {
        "success": False,
        "domain": domain,
        "supported_tls_versions": [],
        "supported_ciphers": [],
        "ocsp_status": None,
        "ct_log_status": None,
        "error": None
    }
    
    # TLS 版本列表
    tls_versions = {
        ssl.TLSVersion.SSLv3: "SSLv3",
        ssl.TLSVersion.TLSv1: "TLSv1",
        ssl.TLSVersion.TLSv1_1: "TLSv1.1",
        ssl.TLSVersion.TLSv1_2: "TLSv1.2",
        ssl.TLSVersion.TLSv1_3: "TLSv1.3",
    }
    
    # 检测支持的 TLS 版本
    supported_versions = []
    for tls_ver in [ssl.TLSVersion.TLSv1_3, ssl.TLSVersion.TLSv1_2, 
                    ssl.TLSVersion.TLSv1_1, ssl.TLSVersion.TLSv1]:
        try:
            context = ssl.SSLContext(ssl.PROTOCOL_TLS)
            context.minimum_version = tls_ver
            context.maximum_version = tls_ver
            context.check_hostname = False
            context.verify_mode = ssl.CERT_NONE
            
            with socket.create_connection((domain, port), timeout=timeout) as sock:
                with context.wrap_socket(sock, server_hostname=domain):
                    supported_versions.append(tls_versions.get(tls_ver, str(tls_ver)))
        except Exception:
            pass
    
    result["supported_tls_versions"] = supported_versions
    
    # 获取密码套件
    try:
        context = ssl.create_default_context()
        context.check_hostname = False
        context.verify_mode = ssl.CERT_NONE
        
        with socket.create_connection((domain, port), timeout=timeout) as sock:
            with context.wrap_socket(sock, server_hostname=domain) as ssock:
                # 获取协商的密码套件
                cipher = ssock.cipher()
                if cipher:
                    result["supported_ciphers"] = [cipher[0]]
    except Exception as e:
        logger.warning(f"Error getting cipher info for {domain}: {e}")
    
    # 获取证书以检查 OCSP
    try:
        context = ssl.create_default_context()
        context.check_hostname = False
        context.verify_mode = ssl.CERT_NONE
        
        with socket.create_connection((domain, port), timeout=timeout) as sock:
            with context.wrap_socket(sock, server_hostname=domain) as ssock:
                cert_der = ssock.getpeercert(binary_form=True)
                cert = x509.load_der_x509_certificate(cert_der, default_backend())
                
                # 检查 OCSP 响应程序
                try:
                    aia_ext = cert.extensions.get_extension_for_oid(
                        x509.oid.ExtensionOID.AUTHORITY_INFORMATION_ACCESS
                    )
                    ocsp_issuer = None
                    for desc in aia_ext.value:
                        if desc.access_method.dotted_string == "1.3.6.1.5.5.7.48.1":
                            ocsp_issuer = desc.access_location.value
                            break
                    result["ocsp_status"] = "available" if ocsp_issuer else "not_available"
                except x509.ExtensionNotFound:
                    result["ocsp_status"] = "not_available"
                
                # 检查证书透明度 (CT)
                try:
                    ct_ext = cert.extensions.get_extension_for_oid(
                        x509.oid.ExtensionOID.PRECERT_SIGNED_CERTIFICATE_TIMESTAMPS
                    )
                    result["ct_log_status"] = "present"
                except x509.ExtensionNotFound:
                    result["ct_log_status"] = "not_present"
        
        result["success"] = True
    except Exception as e:
        result["error"] = f"Error detecting SSL config: {str(e)}"
        logger.warning(f"Error detecting SSL config for {domain}: {e}")
    
    return result


def check_cert_status(domain: str, warn_days: list = None) -> Dict[str, Any]:
    """
    检查证书状态，返回简化的状态信息
    """
    if warn_days is None:
        warn_days = [30, 14, 7, 1]
    
    cert_info = detect_cert(domain)
    
    if not cert_info["success"]:
        return {
            "domain": domain,
            "status": "error",
            "error": cert_info["error"]
        }
    
    days_remaining = cert_info["days_remaining"]
    
    # 判断是否需要告警
    alert_level = None
    if days_remaining < 0:
        alert_level = "expired"
    else:
        for warn_day in sorted(warn_days, reverse=True):
            if days_remaining <= warn_day:
                alert_level = f"warning_{warn_day}"
    
    return {
        "domain": domain,
        "status": cert_info["status"],
        "days_remaining": days_remaining,
        "valid_to": cert_info["valid_to"].isoformat() if cert_info["valid_to"] else None,
        "alert_level": alert_level,
        "issuer": cert_info["issuer"]
    }


def compare_certs(old_cert: Dict[str, Any], new_cert: Dict[str, Any]) -> List[str]:
    """
    比较两个证书，返回变更的字段列表
    
    Args:
        old_cert: 旧证书信息
        new_cert: 新证书信息
    
    Returns:
        list: 变更的字段列表
    """
    changes = []
    
    # 比较各个字段
    fields_to_compare = [
        ("issuer", "颁发者"),
        ("subject", "主题"),
        ("serial_number", "序列号"),
        ("sha1_fingerprint", "SHA-1 指纹"),
        ("sha256_fingerprint", "SHA-256 指纹"),
        ("key_algorithm", "密钥算法"),
        ("key_length", "密钥长度"),
        ("signature_algorithm", "签名算法"),
    ]
    
    for field, label in fields_to_compare:
        old_val = old_cert.get(field)
        new_val = new_cert.get(field)
        if old_val != new_val:
            changes.append(f"{label}: {old_val} -> {new_val}")
    
    # 比较 SAN
    old_san = set(old_cert.get("san", []))
    new_san = set(new_cert.get("san", []))
    if old_san != new_san:
        added = new_san - old_san
        removed = old_san - new_san
        if added:
            changes.append(f"新增 SAN: {', '.join(added)}")
        if removed:
            changes.append(f"移除 SAN: {', '.join(removed)}")
    
    # 比较证书链
    old_chain_len = len(old_cert.get("cert_chain", []))
    new_chain_len = len(new_cert.get("cert_chain", []))
    if old_chain_len != new_chain_len:
        changes.append(f"证书链长度: {old_chain_len} -> {new_chain_len}")
    
    return changes
