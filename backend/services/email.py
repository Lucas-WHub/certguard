"""
邮件服务模块
- 发送验证邮件（验证码/链接）
- 邮件模板
"""
import smtplib
import secrets
from datetime import datetime, timedelta
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Optional
import logging

from sqlalchemy.orm import Session
from models import User, VerificationToken

logger = logging.getLogger(__name__)

# 邮件配置 - 生产环境请使用环境变量
SMTP_HOST = "smtp.example.com"
SMTP_PORT = 587
SMTP_USER = "noreply@example.com"
SMTP_PASSWORD = "your-password"
SMTP_FROM = "CertGuard <noreply@example.com>"
USE_TLS = True

# 前端验证 URL
VERIFY_URL = "http://localhost:3000/verify"


class EmailService:
    def __init__(
        self,
        smtp_host: str = SMTP_HOST,
        smtp_port: int = SMTP_PORT,
        smtp_user: str = SMTP_USER,
        smtp_password: str = SMTP_PASSWORD,
        smtp_from: str = SMTP_FROM,
        use_tls: bool = USE_TLS
    ):
        self.smtp_host = smtp_host
        self.smtp_port = smtp_port
        self.smtp_user = smtp_user
        self.smtp_password = smtp_password
        self.smtp_from = smtp_from
        self.use_tls = use_tls
    
    def send_email(self, to: str, subject: str, html_body: str) -> bool:
        """发送邮件"""
        try:
            msg = MIMEMultipart('alternative')
            msg['Subject'] = subject
            msg['From'] = self.smtp_from
            msg['To'] = to
            
            # 添加纯文本和 HTML 版本
            text_body = html_body.replace('<br>', '\n').replace('<h1>', '').replace('</h1>', '')
            text_body = text_body.replace('<h2>', '').replace('</h2>', '').replace('<p>', '').replace('</p>', '')
            
            part1 = MIMEText(text_body, 'plain')
            part2 = MIMEText(html_body, 'html')
            
            msg.attach(part1)
            msg.attach(part2)
            
            with smtplib.SMTP(self.smtp_host, self.smtp_port) as server:
                if self.use_tls:
                    server.starttls()
                server.login(self.smtp_user, self.smtp_password)
                server.send_message(msg)
            
            logger.info(f"Email sent to {to}")
            return True
        except Exception as e:
            logger.error(f"Failed to send email to {to}: {e}")
            return False
    
    def send_verification_email(self, user: User, db: Session) -> Optional[str]:
        """发送验证邮件，返回 token"""
        # 生成验证 token
        token = secrets.token_urlsafe(32)
        expires_at = datetime.utcnow() + timedelta(hours=24)
        
        # 保存 token 到数据库
        verification = VerificationToken(
            user_id=user.id,
            token=token,
            token_type="email_verify",
            expires_at=expires_at
        )
        db.add(verification)
        db.commit()
        
        # 构建验证链接
        verify_link = f"{VERIFY_URL}/{token}"
        
        # 邮件内容
        subject = "验证您的 CertGuard 账户"
        html_body = f"""
        <html>
        <body style="font-family: Arial, sans-serif; padding: 20px;">
            <h1>欢迎使用 CertGuard</h1>
            <p>您好 {user.username}，</p>
            <p>感谢您注册 CertGuard。请点击以下链接验证您的邮箱：</p>
            <p>
                <a href="{verify_link}" style="background-color: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
                    验证邮箱
                </a>
            </p>
            <p>或者复制以下链接到浏览器：</p>
            <p style="word-break: break-all; color: #666;">{verify_link}</p>
            <p>此链接将在 24 小时后过期。</p>
            <hr>
            <p style="color: #888; font-size: 12px;">
                如果您没有注册 CertGuard，请忽略此邮件。
            </p>
        </body>
        </html>
        """
        
        success = self.send_email(user.email, subject, html_body)
        return token if success else None
    
    def send_password_reset_email(self, user: User, db: Session) -> Optional[str]:
        """发送密码重置邮件"""
        token = secrets.token_urlsafe(32)
        expires_at = datetime.utcnow() + timedelta(hours=1)
        
        verification = VerificationToken(
            user_id=user.id,
            token=token,
            token_type="password_reset",
            expires_at=expires_at
        )
        db.add(verification)
        db.commit()
        
        reset_link = f"{VERIFY_URL}/reset/{token}"
        
        subject = "重置您的 CertGuard 密码"
        html_body = f"""
        <html>
        <body style="font-family: Arial, sans-serif; padding: 20px;">
            <h1>密码重置</h1>
            <p>您好 {user.username}，</p>
            <p>我们收到了您的密码重置请求。请点击以下链接重置密码：</p>
            <p>
                <a href="{reset_link}" style="background-color: #f44336; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
                    重置密码
                </a>
            </p>
            <p>或者复制以下链接到浏览器：</p>
            <p style="word-break: break-all; color: #666;">{reset_link}</p>
            <p>此链接将在 1 小时后过期。</p>
            <hr>
            <p style="color: #888; font-size: 12px;">
                如果您没有请求重置密码，请忽略此邮件。
            </p>
        </body>
        </html>
        """
        
        success = self.send_email(user.email, subject, html_body)
        return token if success else None


# 默认邮件服务实例
email_service = EmailService()


def get_email_service() -> EmailService:
    """获取邮件服务实例"""
    return email_service
