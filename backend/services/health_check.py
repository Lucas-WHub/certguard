import requests
import time
from datetime import datetime
from typing import Dict, Any, List, Optional
from urllib.parse import urlparse
import logging

logger = logging.getLogger(__name__)


def check_domain_health(domain: str, timeout: int = 10) -> Dict[str, Any]:
    """
    检测域名健康状态
    
    Args:
        domain: 域名
        timeout: 超时时间（秒）
    
    Returns:
        dict: 健康检测结果
            - http_status: int, HTTP 响应码
            - http_redirects: list, 重定向链
            - final_url: str, 最终 URL
            - hsts_enabled: bool, HSTS 是否启用
            - hsts_max_age: int, HSTS max-age
            - hsts_subdomains: bool, 是否包含子域
            - hsts_preload: bool, 是否预加载
            - response_time_ms: int, 响应时间（毫秒）
    """
    result = {
        "success": False,
        "domain": domain,
        "http_status": None,
        "http_redirects": [],
        "final_url": None,
        "hsts_enabled": False,
        "hsts_max_age": None,
        "hsts_subdomains": False,
        "hsts_preload": False,
        "response_time_ms": None,
        "error": None
    }
    
    # 尝试 HTTPS
    urls_to_try = [f"https://{domain}", f"http://{domain}"]
    
    for url in urls_to_try:
        start_time = time.time()
        
        try:
            # 使用 session 来跟踪重定向
            session = requests.Session()
            
            response = session.get(
                url, 
                timeout=timeout, 
                allow_redirects=True,
                verify=True
            )
            
            # 响应时间
            result["response_time_ms"] = int((time.time() - start_time) * 1000)
            
            # HTTP 状态码
            result["http_status"] = response.status_code
            
            # 最终 URL
            result["final_url"] = response.url
            
            # 重定向链
            redirects = []
            for r in response.history:
                redirects.append({
                    "status_code": r.status_code,
                    "url": r.url
                })
            redirects.append({
                "status_code": response.status_code,
                "url": response.url
            })
            result["http_redirects"] = redirects
            
            # HSTS 检测
            if "Strict-Transport-Security" in response.headers:
                hsts_header = response.headers["Strict-Transport-Security"]
                result["hsts_enabled"] = True
                
                # 解析 HSTS 头
                parts = hsts_header.split(";")
                for part in parts:
                    part = part.strip()
                    if part.startswith("max-age="):
                        try:
                            result["hsts_max_age"] = int(part.split("=")[1])
                        except (ValueError, IndexError):
                            pass
                    elif part == "includeSubDomains":
                        result["hsts_subdomains"] = True
                    elif part == "preload":
                        result["hsts_preload"] = True
            
            result["success"] = True
            logger.info(f"Health check successful for {domain}")
            break
            
        except requests.exceptions.SSLError as e:
            # SSL 错误，尝试 HTTP
            logger.warning(f"SSL error for {domain}, trying HTTP: {e}")
            if url.startswith("https"):
                continue
            result["error"] = f"SSL error: {str(e)}"
            
        except requests.exceptions.Timeout:
            result["error"] = "Connection timeout"
            logger.warning(f"Timeout connecting to {domain}")
            
        except requests.exceptions.ConnectionError as e:
            result["error"] = f"Connection error: {str(e)}"
            logger.warning(f"Connection error for {domain}: {e}")
            
        except Exception as e:
            result["error"] = f"Error: {str(e)}"
            logger.error(f"Error checking health for {domain}: {e}")
    
    return result


def check_redirect_chain(domain: str, timeout: int = 10) -> List[Dict[str, str]]:
    """
    检测域名重定向链
    
    Args:
        domain: 域名
        timeout: 超时时间
    
    Returns:
        list: 重定向链
    """
    redirects = []
    
    try:
        response = requests.get(
            f"http://{domain}",
            timeout=timeout,
            allow_redirects=True,
            stream=True
        )
        
        for r in response.history:
            redirects.append({
                "status_code": str(r.status_code),
                "url": r.url
            })
        
        redirects.append({
            "status_code": str(response.status_code),
            "url": response.url
        })
        
    except Exception as e:
        logger.warning(f"Error checking redirect chain for {domain}: {e}")
    
    return redirects


def check_hsts(domain: str, timeout: int = 10) -> Dict[str, Any]:
    """
    检测 HSTS 配置
    
    Args:
        domain: 域名
        timeout: 超时时间
    
    Returns:
        dict: HSTS 配置信息
    """
    result = {
        "enabled": False,
        "max_age": None,
        "include_subdomains": False,
        "preload": False,
        "error": None
    }
    
    try:
        response = requests.get(
            f"https://{domain}",
            timeout=timeout,
            allow_redirects=False
        )
        
        if "Strict-Transport-Security" in response.headers:
            result["enabled"] = True
            
            hsts_header = response.headers["Strict-Transport-Security"]
            parts = hsts_header.split(";")
            
            for part in parts:
                part = part.strip()
                if part.startswith("max-age="):
                    try:
                        result["max_age"] = int(part.split("=")[1])
                    except (ValueError, IndexError):
                        pass
                elif part == "includeSubDomains":
                    result["include_subdomains"] = True
                elif part == "preload":
                    result["preload"] = True
                    
    except Exception as e:
        result["error"] = str(e)
        logger.warning(f"Error checking HSTS for {domain}: {e}")
    
    return result


def check_http_status(domain: str, timeout: int = 10) -> Dict[str, Any]:
    """
    快速检测 HTTP 状态码
    
    Args:
        domain: 域名
        timeout: 超时时间
    
    Returns:
        dict: HTTP 状态信息
    """
    result = {
        "domain": domain,
        "https_status": None,
        "http_status": None,
        "error": None
    }
    
    # 尝试 HTTPS
    try:
        response = requests.get(
            f"https://{domain}",
            timeout=timeout,
            allow_redirects=False
        )
        result["https_status"] = response.status_code
    except Exception as e:
        result["error"] = f"HTTPS error: {str(e)}"
    
    # 尝试 HTTP
    try:
        response = requests.get(
            f"http://{domain}",
            timeout=timeout,
            allow_redirects=False
        )
        result["http_status"] = response.status_code
    except Exception as e:
        if not result["error"]:
            result["error"] = f"HTTP error: {str(e)}"
    
    return result
