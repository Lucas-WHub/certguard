import requests
import time
import json
from datetime import datetime
from typing import Dict, Any, Optional
import logging

logger = logging.getLogger(__name__)

# SSL Labs API 配置
SSL_LABS_API_BASE = "https://api.ssllabs.com/api/v3"
SSL_LABS_API_KEY = None  # 如果需要 API key 可以在这里设置（当前公开 API 不需要 key）


class SSLLabsClient:
    """SSL Labs API 客户端"""
    
    def __init__(self, api_key: str = None):
        self.api_base = SSL_LABS_API_BASE
        self.api_key = api_key
    
    def analyze_host(self, host: str, publish: bool = False, 
                     start_new: bool = True, all_durations: bool = False) -> Dict[str, Any]:
        """
        分析主机 SSL 配置
        
        Args:
            host: 主机名 (如 example.com)
            publish: 是否公开结果
            start_new: 是否开始新的检测
            all_durations: 是否返回所有历史数据
        
        Returns:
            dict: 分析结果
        """
        endpoint = f"{self.api_base}/analyze"
        
        params = {
            "host": host,
            "publish": "on" if publish else "off",
            "startNew": "on" if start_new else "off",
            "all": "on" if all_durations else "off"
        }
        
        if self.api_key:
            params["key"] = self.api_key
        
        try:
            response = requests.get(endpoint, params=params, timeout=30)
            response.raise_for_status()
            return response.json()
        except requests.RequestException as e:
            logger.error(f"SSL Labs API error: {e}")
            return {
                "status": "ERROR",
                "error": str(e)
            }
    
    def get_results(self, host: str, all_durations: bool = False) -> Dict[str, Any]:
        """
        获取已存在的检测结果
        
        Args:
            host: 主机名
            all_durations: 是否返回所有历史数据
        
        Returns:
            dict: 检测结果
        """
        return self.analyze_host(host, start_new=False, all_durations=all_durations)
    
    def wait_for_results(self, host: str, max_wait: int = 300, 
                         poll_interval: int = 10) -> Dict[str, Any]:
        """
        等待检测完成
        
        Args:
            host: 主机名
            max_wait: 最大等待时间（秒）
            poll_interval: 轮询间隔（秒）
        
        Returns:
            dict: 最终检测结果
        """
        start_time = time.time()
        
        while time.time() - start_time < max_wait:
            result = self.analyze_host(host, start_new=True)
            
            status = result.get("status")
            logger.info(f"SSL Labs status for {host}: {status}")
            
            if status == "READY":
                return result
            elif status == "ERROR":
                return result
            elif status in ["pending", "IN_PROGRESS"]:
                time.sleep(poll_interval)
            else:
                logger.warning(f"Unknown SSL Labs status: {status}")
                break
        
        return {
            "status": "TIMEOUT",
            "message": f"Analysis timed out after {max_wait} seconds"
        }
    
    def parse_grade(self, grade: str) -> Dict[str, Any]:
        """解析评级"""
        grade_map = {
            "A+": {"letter": "A+", "score": 100, "level": "excellent"},
            "A": {"letter": "A", "score": 95, "level": "excellent"},
            "A-": {"letter": "A-", "score": 90, "level": "good"},
            "B": {"letter": "B", "score": 80, "level": "good"},
            "C": {"letter": "C", "score": 70, "level": "fair"},
            "D": {"letter": "D", "score": 60, "level": "poor"},
            "E": {"letter": "E", "score": 50, "level": "poor"},
            "F": {"letter": "F", "score": 40, "level": "very_poor"},
            "T": {"letter": "T", "score": 0, "level": "no_trust"},
            "M": {"letter": "M", "score": 0, "level": "certificate_mismatch"},
            "R": {"letter": "R", "score": 0, "level": "revoked"},
        }
        return grade_map.get(grade, {"letter": grade, "score": 0, "level": "unknown"})
    
    def extract_results(self, ssl_labs_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        从 SSL Labs 响应中提取关键信息
        
        Args:
            ssl_labs_data: SSL Labs API 响应
        
        Returns:
            dict: 提取后的结果
        """
        result = {
            "success": False,
            "status": ssl_labs_data.get("status"),
            "grade": None,
            "score": None,
            "certificate_score": None,
            "protocol_support_score": None,
            "key_exchange_score": None,
            "cipher_suite_score": None,
            "protocols": [],
            "ciphers": [],
            "details": {}
        }
        
        if ssl_labs_data.get("status") != "READY":
            return result
        
        # 获取端点信息
        endpoints = ssl_labs_data.get("endpoints", [])
        if not endpoints:
            return result
        
        # 取第一个端点（通常是主要 IP）
        endpoint = endpoints[0]
        
        # 评级和得分
        result["grade"] = endpoint.get("grade")
        result["score"] = endpoint.get("score")
        
        # 详细得分
        details = endpoint.get("details", {})
        if details:
            result["certificate_score"] = details.get("certChains", [{}])[0].get("chainRating") if details.get("certChains") else None
            result["protocol_support_score"] = details.get("protocols", [{}])[0].get("q") if details.get("protocols") else None
            result["key_exchange_score"] = details.get("keyExchange", {}).get("score") if details.get("keyExchange") else None
            result["cipher_suite_score"] = details.get("cipherSuites", [{}])[0].get("q") if details.get("cipherSuites") else None
        
        # 协议支持
        if details.get("protocols"):
            for proto in details["protocols"]:
                result["protocols"].append({
                    "name": proto.get("name"),
                    "version": proto.get("version"),
                    "v": proto.get("v"),
                    "q": proto.get("q"),  # quality rating
                })
        
        # 密码套件
        if details.get("cipherSuites"):
            for cipher in details["cipherSuites"]:
                cipher_info = {
                    "name": cipher.get("name"),
                    "q": cipher.get("q"),
                    "k": cipher.get("k"),  # key bits
                    "e": cipher.get("e"),  # eff bits
                }
                result["ciphers"].append(cipher_info)
        
        # 检测配置问题
        warnings = []
        
        # TLS 版本检查
        protocols = [p.get("name") for p in result["protocols"]]
        if "SSL" in str(protocols) or "TLSv1.0" in str(protocols) or "TLSv1.1" in str(protocols):
            warnings.append("使用了不安全的 TLS 版本 (TLS 1.0/1.1)")
        
        # 密码套件检查
        weak_ciphers = [c["name"] for c in result["ciphers"] if c.get("q") in ["W", "F"]]
        if weak_ciphers:
            warnings.append(f"使用了弱密码套件: {', '.join(weak_ciphers[:3])}")
        
        # 证书链问题
        if details.get("certChains"):
            chain = details["certChains"][0]
            if chain.get("issues"):
                warnings.append(f"证书链问题: {chain.get('issues')}")
        
        result["warnings"] = warnings
        result["success"] = True
        
        return result


# 全局客户端实例
_ssl_labs_client = None


def get_ssl_labs_client() -> SSLLabsClient:
    """获取 SSL Labs 客户端实例"""
    global _ssl_labs_client
    if _ssl_labs_client is None:
        _ssl_labs_client = SSLLabsClient()
    return _ssl_labs_client


def analyze_ssl_labs(domain: str, wait: bool = False) -> Dict[str, Any]:
    """
    分析域名的 SSL Labs 结果
    
    Args:
        domain: 域名
        wait: 是否等待检测完成
    
    Returns:
        dict: 分析结果
    """
    client = get_ssl_labs_client()
    
    if wait:
        result = client.wait_for_results(domain)
    else:
        result = client.get_results(domain)
    
    if result.get("status") == "READY":
        return client.extract_results(result)
    
    return {
        "success": False,
        "status": result.get("status"),
        "message": result.get("statusMessage", "Analysis in progress or failed")
    }
