from sqlalchemy import Column, Integer, String, DateTime, Boolean, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), default="user")  # admin / user
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # 关联
    domains = relationship("Domain", back_populates="owner", cascade="all, delete-orphan")
    verification_tokens = relationship("VerificationToken", back_populates="user", cascade="all, delete-orphan")


class VerificationToken(Base):
    __tablename__ = "verification_tokens"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    token = Column(String(255), unique=True, nullable=False, index=True)
    token_type = Column(String(20), default="email_verify")  # email_verify, password_reset
    expires_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    user = relationship("User", back_populates="verification_tokens")


class Domain(Base):
    __tablename__ = "domains"
    
    id = Column(Integer, primary_key=True, index=True)
    domain = Column(String, unique=True, index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    added_at = Column(DateTime, default=datetime.utcnow)
    last_checked_at = Column(DateTime, nullable=True)
    status = Column(String, default="normal")  # normal/warning/expired
    
    # 新增：额外配置字段
    port = Column(Integer, default=443)  # 支持自定义端口
    ignore_errors = Column(Boolean, default=False)  # 忽略错误，不告警
    
    certificates = relationship("Certificate", back_populates="domain", cascade="all, delete-orphan")
    alerts = relationship("Alert", back_populates="domain", cascade="all, delete-orphan")
    cert_history = relationship("CertificateHistory", back_populates="domain", cascade="all, delete-orphan")
    ssl_labs_results = relationship("SSLLabsResult", back_populates="domain", cascade="all, delete-orphan")
    health_checks = relationship("HealthCheck", back_populates="domain", cascade="all, delete-orphan")
    owner = relationship("User", back_populates="domains")


class Certificate(Base):
    __tablename__ = "certificates"
    
    id = Column(Integer, primary_key=True, index=True)
    domain_id = Column(Integer, ForeignKey("domains.id"), nullable=False)
    issuer = Column(String, nullable=True)
    subject = Column(String, nullable=True)
    valid_from = Column(DateTime, nullable=True)
    valid_to = Column(DateTime, nullable=True)
    serial_number = Column(String, nullable=True)
    detected_at = Column(DateTime, default=datetime.utcnow)
    
    # 新增：证书详情增强字段
    cert_chain = Column(Text, nullable=True)  # 证书链 (JSON)
    sha1_fingerprint = Column(String, nullable=True)  # SHA-1 指纹
    sha256_fingerprint = Column(String, nullable=True)  # SHA-256 指纹
    san = Column(Text, nullable=True)  # 主题备用名称 (JSON)
    key_algorithm = Column(String, nullable=True)  # 密钥算法
    key_length = Column(Integer, nullable=True)  # 密钥长度
    signature_algorithm = Column(String, nullable=True)  # 签名算法
    
    # 新增：SSL 配置检测字段
    supported_tls_versions = Column(Text, nullable=True)  # 支持的 TLS 版本 (JSON)
    supported_ciphers = Column(Text, nullable=True)  # 支持的密码套件 (JSON)
    ocsp_status = Column(String, nullable=True)  # OCSP 状态
    ct_log_status = Column(Text, nullable=True)  # 证书透明度状态
    
    domain = relationship("Domain", back_populates="certificates")


class CertificateHistory(Base):
    """证书历史版本"""
    __tablename__ = "certificate_history"
    
    id = Column(Integer, primary_key=True, index=True)
    domain_id = Column(Integer, ForeignKey("domains.id"), nullable=False)
    detected_at = Column(DateTime, default=datetime.utcnow)
    
    # 证书信息快照
    issuer = Column(String, nullable=True)
    subject = Column(String, nullable=True)
    valid_from = Column(DateTime, nullable=True)
    valid_to = Column(DateTime, nullable=True)
    serial_number = Column(String, nullable=True)
    sha1_fingerprint = Column(String, nullable=True)
    sha256_fingerprint = Column(String, nullable=True)
    san = Column(Text, nullable=True)
    
    # 变化对比
    changes = Column(Text, nullable=True)  # JSON: 记录变更的字段
    
    domain = relationship("Domain", back_populates="cert_history")


class SSLLabsResult(Base):
    """SSL Labs 检测结果"""
    __tablename__ = "ssl_labs_results"
    
    id = Column(Integer, primary_key=True, index=True)
    domain_id = Column(Integer, ForeignKey("domains.id"), nullable=False)
    checked_at = Column(DateTime, default=datetime.utcnow)
    
    # SSL Labs 数据
    grade = Column(String, nullable=True)  # A-F
    score = Column(Integer, nullable=True)  # 0-100
    
    # 详细得分
    certificate_score = Column(Integer, nullable=True)
    protocol_support_score = Column(Integer, nullable=True)
    key_exchange_score = Column(Integer, nullable=True)
    cipher_suite_score = Column(Integer, nullable=True)
    
    # 协议支持
    protocols = Column(Text, nullable=True)  # JSON: 支持的协议
    ciphers = Column(Text, nullable=True)  # JSON: 支持的密码套件
    
    # 其他信息
    details = Column(Text, nullable=True)  # JSON: 完整结果
    
    domain = relationship("Domain", back_populates="ssl_labs_results")


class HealthCheck(Base):
    """域名健康检测"""
    __tablename__ = "health_checks"
    
    id = Column(Integer, primary_key=True, index=True)
    domain_id = Column(Integer, ForeignKey("domains.id"), nullable=False)
    checked_at = Column(DateTime, default=datetime.utcnow)
    
    # HTTP 检测
    http_status = Column(Integer, nullable=True)  # HTTP 响应码
    http_redirects = Column(Text, nullable=True)  # 重定向链 (JSON)
    final_url = Column(String, nullable=True)  # 最终 URL
    
    # HSTS 检测
    hsts_enabled = Column(Boolean, nullable=True)
    hsts_max_age = Column(Integer, nullable=True)
    hsts_subdomains = Column(Boolean, nullable=True)
    hsts_preload = Column(Boolean, nullable=True)
    
    # 响应时间
    response_time_ms = Column(Integer, nullable=True)
    
    domain = relationship("Domain", back_populates="health_checks")


class Alert(Base):
    __tablename__ = "alerts"
    
    id = Column(Integer, primary_key=True, index=True)
    domain_id = Column(Integer, ForeignKey("domains.id"), nullable=False)
    alert_type = Column(String, nullable=False)  # warning/expired/config/ssl_labs/health
    severity = Column(String, default="warning")  # info/warning/critical
    message = Column(String, nullable=True)
    details = Column(Text, nullable=True)  # JSON: 详细信息
    sent_at = Column(DateTime, default=datetime.utcnow)
    channel = Column(String, default="webhook")  # email/webhook
    
    domain = relationship("Domain", back_populates="alerts")


class Settings(Base):
    __tablename__ = "settings"
    
    id = Column(Integer, primary_key=True, index=True)
    warn_days = Column(String, default="[30, 14, 7, 1]")  # JSON string
    email_enabled = Column(Boolean, default=False)
    webhook_enabled = Column(Boolean, default=True)
    webhook_url = Column(String, nullable=True)
    webhook_type = Column(String, default="dingtalk")  # dingtalk/wechat
    
    # 新增：高级告警配置
    ssl_labs_alerts_enabled = Column(Boolean, default=True)
    ssl_labs_grade_threshold = Column(String, default="B")  # 低于此等级告警
    config_alerts_enabled = Column(Boolean, default=True)  # TLS 1.0/1.1 等配置告警
    chain_alerts_enabled = Column(Boolean, default=True)  # 证书链不完整告警
    health_alerts_enabled = Column(Boolean, default=False)  # 域名健康告警
