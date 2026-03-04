from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import logging

from database import init_db
from scheduler import start_scheduler, stop_scheduler, get_scheduler_status
from routers import domains, cert, alerts, settings, stats, auth, admin

# 配置日志
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

logger = logging.getLogger(__name__)

# 创建 FastAPI 应用
app = FastAPI(
    title="CertGuard API",
    description="SSL Certificate Guardian - SSL 证书管理工具",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# 配置 CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(auth.router, tags=["Authentication"])
app.include_router(admin.router, tags=["Admin"])
app.include_router(domains.router, prefix="/api/domains", tags=["Domains"])
app.include_router(cert.router, prefix="/api/cert", tags=["Certificates"])
app.include_router(alerts.router, prefix="/api/alerts", tags=["Alerts"])
app.include_router(settings.router, prefix="/api/settings", tags=["Settings"])
app.include_router(stats.router, prefix="/api/stats", tags=["Statistics"])

@app.on_event("startup")
async def startup_event():
    """应用启动"""
    logger.info("Starting CertGuard...")
    init_db()
    start_scheduler()
    logger.info("CertGuard started successfully")

@app.on_event("shutdown")
async def shutdown_event():
    """应用关闭"""
    logger.info("Shutting down CertGuard...")
    stop_scheduler()
    logger.info("CertGuard stopped")

@app.get("/")
def root():
    """根路径"""
    return {
        "name": "CertGuard API",
        "version": "1.0.0",
        "description": "SSL Certificate Guardian",
        "docs": "/docs"
    }

@app.get("/health")
def health_check():
    """健康检查"""
    scheduler_status = get_scheduler_status()
    return {
        "status": "healthy",
        "scheduler": scheduler_status
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
