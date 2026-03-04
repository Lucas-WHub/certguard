# CertGuard Backend

FastAPI 后端服务

## 环境要求

- Python 3.10+

## 快速开始

### 1. 创建虚拟环境

```bash
python -m venv venv
source venv/bin/activate  # Linux/Mac
# venv\Scripts\activate  # Windows
```

### 2. 安装依赖

```bash
pip install -r requirements.txt
```

### 3. 启动服务

```bash
python main.py
```

服务将在 http://localhost:8000 启动

## API 文档

启动后访问 http://localhost:8000/docs 查看 Swagger 文档

## 测试

```bash
pytest tests/ -v
```

## 项目结构

```
backend/
├── main.py              # 应用入口
├── models.py            # 数据模型
├── database.py          # 数据库配置
├── cert_detector.py     # 证书检测
├── scheduler.py         # 定时任务
├── alert.py             # 告警模块
├── routers/             # API 路由
├── core/                # 核心功能
├── services/            # 服务层
└── requirements.txt     # 依赖
```
