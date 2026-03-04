import json
import httpx
import logging
from datetime import datetime, timedelta
from typing import Optional, Dict, Any, List
from sqlalchemy.orm import Session
from models import Domain, Alert, Settings

logger = logging.getLogger(__name__)

class AlertManager:
    """告警管理器（增强版）"""
    
    def __init__(self, db: Session):
        self.db = db
    
    def get_settings(self) -> Settings:
        """获取告警设置"""
        settings = self.db.query(Settings).first()
        if not settings:
            settings = Settings()
            self.db.add(settings)
            self.db.commit()
        return settings
    
    def should_alert(self, domain_id: int, alert_type: str, hours: int = 24) -> bool:
        """
        检查是否应该发送告警（避免重复告警）
        
        Args:
            domain_id: 域名 ID
            alert_type: 告警类型
            hours: 多少小时内不重复告警
        
        Returns:
            bool: 是否应该发送告警
        """
        cutoff = datetime.utcnow() - timedelta(hours=hours)
        recent_alert = self.db.query(Alert).filter(
            Alert.domain_id == domain_id,
            Alert.alert_type == alert_type,
            Alert.sent_at > cutoff
        ).first()
        
        return recent_alert is None
    
    def send_webhook_alert(self, webhook_url: str, webhook_type: str, 
                          domain: str, days_remaining: int, alert_type: str,
                          details: Dict[str, Any] = None) -> bool:
        """
        发送 Webhook 告警
        
        Args:
            webhook_url: Webhook 地址
            webhook_type: 钉钉/企业微信
            domain: 域名
            days_remaining: 剩余天数（可选）
            alert_type: 告警类型
            details: 详细信息
        
        Returns:
            bool: 是否发送成功
        """
        try:
            if webhook_type == "dingtalk":
                return self._send_dingtalk(webhook_url, domain, days_remaining, alert_type, details)
            elif webhook_type == "wechat":
                return self._send_wechat(webhook_url, domain, days_remaining, alert_type, details)
            else:
                logger.warning(f"Unknown webhook type: {webhook_type}")
                return False
        except Exception as e:
            logger.error(f"Failed to send webhook alert: {e}")
            return False
    
    def _send_dingtalk(self, webhook_url: str, domain: str, 
                      days_remaining: int, alert_type: str, 
                      details: Dict[str, Any] = None) -> bool:
        """发送钉钉告警"""
        # 根据告警类型确定标题和颜色
        if alert_type == "expired":
            title = "🔴 SSL 证书已过期"
            color = "FF0000"
        elif alert_type == "ssl_labs_low":
            title = "🔴 SSL Labs 评级过低"
            color = "FF0000"
        elif alert_type == "config_issue":
            title = "🟠 SSL 配置问题"
            color = "FFA500"
        elif alert_type == "chain_incomplete":
            title = "🟠 证书链不完整"
            color = "FFA500"
        elif alert_type == "health_check_failed":
            title = "🔴 域名健康检查失败"
            color = "FF0000"
        elif days_remaining is not None and days_remaining <= 7:
            title = "🔴 SSL 证书即将过期（7天内）"
            color = "FF0000"
        elif days_remaining is not None and days_remaining <= 14:
            title = "🟠 SSL 证书即将过期（14天内）"
            color = "FFA500"
        else:
            title = "🟡 SSL 证书即将过期（30天内）"
            color = "FFFF00"
        
        # 构建消息内容
        message_text = f"**域名**: {domain}\n\n"
        
        if days_remaining is not None:
            message_text += f"**剩余天数**: {days_remaining} 天\n\n"
        
        message_text += f"**告警类型**: {alert_type}\n\n"
        
        if details:
            for key, value in details.items():
                message_text += f"**{key}**: {value}\n\n"
        
        message_text += f"**时间**: {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')}"
        
        message = {
            "msgtype": "markdown",
            "markdown": {
                "title": title,
                "text": f"## {title}\n\n{message_text}"
            }
        }
        
        with httpx.Client(timeout=10) as client:
            response = client.post(webhook_url, json=message)
            if response.status_code == 200:
                result = response.json()
                if result.get("errcode") == 0:
                    logger.info(f"DingTalk alert sent successfully for {domain}")
                    return True
                else:
                    logger.error(f"DingTalk API error: {result}")
                    return False
            else:
                logger.error(f"DingTalk request failed: {response.status_code}")
                return False
    
    def _send_wechat(self, webhook_url: str, domain: str, 
                    days_remaining: int, alert_type: str,
                    details: Dict[str, Any] = None) -> bool:
        """发送企业微信告警"""
        # 根据告警类型确定标题
        if alert_type == "expired":
            title = "🔴 SSL 证书已过期"
        elif alert_type == "ssl_labs_low":
            title = "🔴 SSL Labs 评级过低"
        elif alert_type == "config_issue":
            title = "🟠 SSL 配置问题"
        elif alert_type == "chain_incomplete":
            title = "🟠 证书链不完整"
        elif alert_type == "health_check_failed":
            title = "🔴 域名健康检查失败"
        elif days_remaining is not None and days_remaining <= 7:
            title = "🔴 SSL 证书即将过期（7天内）"
        elif days_remaining is not None and days_remaining <= 14:
            title = "🟠 SSL 证书即将过期（14天内）"
        else:
            title = "🟡 SSL 证书即将过期（30天内）"
        
        # 构建消息内容
        message_content = f"## {title}\n\n"
        message_content += f"> **域名**: {domain}\n\n"
        
        if days_remaining is not None:
            message_content += f"> **剩余天数**: {days_remaining} 天\n\n"
        
        message_content += f"> **告警类型**: {alert_type}\n\n"
        
        if details:
            for key, value in details.items():
                message_content += f"> **{key}**: {value}\n\n"
        
        message_content += f"> **时间**: {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')}"
        
        message = {
            "msgtype": "markdown",
            "markdown": {
                "content": message_content
            }
        }
        
        with httpx.Client(timeout=10) as client:
            response = client.post(webhook_url, json=message)
            if response.status_code == 200:
                result = response.json()
                if result.get("errcode") == 0:
                    logger.info(f"WeChat alert sent successfully for {domain}")
                    return True
                else:
                    logger.error(f"WeChat API error: {result}")
                    return False
            else:
                logger.error(f"WeChat request failed: {response.status_code}")
                return False
    
    def create_alert(self, domain_id: int, alert_type: str, message: str, 
                    channel: str = "webhook", severity: str = "warning",
                    details: Dict[str, Any] = None) -> Optional[Alert]:
        """创建告警记录"""
        alert = Alert(
            domain_id=domain_id,
            alert_type=alert_type,
            severity=severity,
            message=message,
            details=json.dumps(details) if details else None,
            channel=channel
        )
        self.db.add(alert)
        self.db.commit()
        self.db.refresh(alert)
        return alert
    
    def process_alert(self, domain: str, cert_info: Dict[str, Any]) -> bool:
        """处理证书过期告警"""
        settings = self.get_settings()
        
        if not settings.webhook_enabled or not settings.webhook_url:
            logger.info("Webhook not enabled, skipping alert")
            return False
        
        if not cert_info.get("success"):
            logger.warning(f"Cert detection failed for {domain}, skipping alert")
            return False
        
        days_remaining = cert_info.get("days_remaining")
        if days_remaining is None:
            return False
        
        # 检查是否需要告警
        warn_days = json.loads(settings.warn_days) if settings.warn_days else [30, 14, 7, 1]
        
        alert_type = None
        if days_remaining < 0:
            alert_type = "expired"
        else:
            for warn_day in sorted(warn_days, reverse=True):
                if days_remaining <= warn_day:
                    alert_type = f"warning_{warn_day}"
                    break
        
        if not alert_type:
            return False
        
        # 检查是否应该发送告警
        domain_obj = self.db.query(Domain).filter(Domain.domain == domain).first()
        if not domain_obj:
            return False
        
        if not self.should_alert(domain_obj.id, alert_type):
            logger.info(f"Alert recently sent for {domain}, skipping")
            return False
        
        # 发送告警
        success = self.send_webhook_alert(
            settings.webhook_url,
            settings.webhook_type,
            domain,
            days_remaining,
            alert_type
        )
        
        if success:
            self.create_alert(
                domain_obj.id,
                alert_type,
                f"Certificate {alert_type}: {days_remaining} days remaining",
                "webhook",
                "critical" if days_remaining < 0 else "warning"
            )
        
        return success
    
    def process_ssl_labs_alert(self, domain: str, ssl_labs_info: Dict[str, Any]) -> bool:
        """处理 SSL Labs 评级告警"""
        settings = self.get_settings()
        
        if not settings.webhook_enabled or not settings.webhook_url:
            return False
        
        if not settings.ssl_labs_alerts_enabled:
            logger.info("SSL Labs alerts disabled, skipping")
            return False
        
        if not ssl_labs_info.get("success"):
            return False
        
        grade = ssl_labs_info.get("grade", "N/A")
        grade_threshold = settings.ssl_labs_grade_threshold or "B"
        
        # 判断是否低于阈值
        grade_order = ["A+", "A", "A-", "B", "C", "D", "E", "F", "T", "M", "R"]
        try:
            current_idx = grade_order.index(grade) if grade in grade_order else len(grade_order)
            threshold_idx = grade_order.index(grade_threshold) if grade_threshold in grade_order else 3
            is_below_threshold = current_idx >= threshold_idx
        except ValueError:
            is_below_threshold = False
        
        if not is_below_threshold:
            return False
        
        # 检查是否应该发送告警
        domain_obj = self.db.query(Domain).filter(Domain.domain == domain).first()
        if not domain_obj:
            return False
        
        if not self.should_alert(domain_obj.id, "ssl_labs_low"):
            logger.info(f"SSL Labs alert recently sent for {domain}, skipping")
            return False
        
        details = {
            "Grade": grade or "N/A",
            "Score": str(ssl_labs_info.get("score", "N/A")),
            "Warnings": ", ".join(ssl_labs_info.get("warnings", [])) if ssl_labs_info.get("warnings") else "None"
        }
        
        success = self.send_webhook_alert(
            settings.webhook_url,
            settings.webhook_type,
            domain,
            None,
            "ssl_labs_low",
            details
        )
        
        if success:
            self.create_alert(
                domain_obj.id,
                "ssl_labs_low",
                f"SSL Labs grade {grade} is below threshold {grade_threshold}",
                "webhook",
                "critical" if grade in ["F", "T", "M", "R"] else "warning",
                details
            )
        
        return success
    
    def process_config_alert(self, domain: str, ssl_config: Dict[str, Any]) -> bool:
        """处理 SSL 配置问题告警"""
        settings = self.get_settings()
        
        if not settings.webhook_enabled or not settings.webhook_url:
            return False
        
        if not settings.config_alerts_enabled:
            logger.info("Config alerts disabled, skipping")
            return False
        
        issues = []
        
        # TLS 版本检查
        tls_versions = ssl_config.get("supported_tls_versions", [])
        if "TLSv1.1" in str(tls_versions) or "TLSv1" in str(tls_versions):
            issues.append("使用了不安全的 TLS 版本 (TLS 1.0/1.1)")
        
        # 证书链检查
        cert_chain = ssl_config.get("cert_chain", [])
        if not cert_chain or len(cert_chain) < 2:
            issues.append("证书链不完整")
        
        # OCSP 检查
        if ssl_config.get("ocsp_status") == "not_available":
            issues.append("OCSP 响应不可用")
        
        # CT 日志检查
        if ssl_config.get("ct_log_status") == "not_present":
            issues.append("缺少证书透明度 (CT) 日志")
        
        if not issues:
            return False
        
        # 检查是否应该发送告警
        domain_obj = self.db.query(Domain).filter(Domain.domain == domain).first()
        if not domain_obj:
            return False
        
        if not self.should_alert(domain_obj.id, "config_issue"):
            logger.info(f"Config alert recently sent for {domain}, skipping")
            return False
        
        details = {"Issues": "; ".join(issues)}
        
        success = self.send_webhook_alert(
            settings.webhook_url,
            settings.webhook_type,
            domain,
            None,
            "config_issue",
            details
        )
        
        if success:
            self.create_alert(
                domain_obj.id,
                "config_issue",
                f"SSL config issues: {'; '.join(issues)}",
                "webhook",
                "warning",
                details
            )
        
        return success
    
    def process_health_alert(self, domain: str, health_info: Dict[str, Any]) -> bool:
        """处理域名健康检查告警"""
        settings = self.get_settings()
        
        if not settings.webhook_enabled or not settings.webhook_url:
            return False
        
        if not settings.health_alerts_enabled:
            logger.info("Health alerts disabled, skipping")
            return False
        
        issues = []
        
        # HTTP 状态码检查
        http_status = health_info.get("http_status")
        if http_status and http_status >= 400:
            issues.append(f"HTTP 错误状态码: {http_status}")
        
        # 重定向过多
        redirects = health_info.get("http_redirects", [])
        if len(redirects) > 5:
            issues.append(f"重定向链过长: {len(redirects)} 次重定向")
        
        # HSTS 检查
        if not health_info.get("hsts_enabled"):
            issues.append("未启用 HSTS")
        
        # 响应时间检查
        response_time = health_info.get("response_time_ms")
        if response_time and response_time > 5000:
            issues.append(f"响应时间过长: {response_time}ms")
        
        if not issues:
            return False
        
        # 检查是否应该发送告警
        domain_obj = self.db.query(Domain).filter(Domain.domain == domain).first()
        if not domain_obj:
            return False
        
        if not self.should_alert(domain_obj.id, "health_check_failed"):
            logger.info(f"Health alert recently sent for {domain}, skipping")
            return False
        
        details = {"Issues": "; ".join(issues)}
        
        success = self.send_webhook_alert(
            settings.webhook_url,
            settings.webhook_type,
            domain,
            None,
            "health_check_failed",
            details
        )
        
        if success:
            self.create_alert(
                domain_obj.id,
                "health_check_failed",
                f"Health check issues: {'; '.join(issues)}",
                "webhook",
                "warning",
                details
            )
        
        return success
