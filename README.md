# CertGuard 🛡️

[![GitHub stars](https://img.shields.io/github/stars/certguard/certguard?style=flat)](https://github.com/Lucas-WHub/certguard/stargazers)
[![GitHub license](https://img.shields.io/github/license/certguard/certguard?style=flat)](https://github.com/Lucas-WHub/certguard/blob/main/LICENSE)
[![Python Version](https://img.shields.io/badge/python-3.10+-blue?style=flat)](https://www.python.org/)
[![React Version](https://img.shields.io/badge/react-18+-blue?style=flat)](https://reactjs.org/)

>中小企业 SSL 证书管理工具 - 自动检测、告警、续期

CertGuard 是一款专为零基础用户设计的 SSL 证书管理工具，帮助您轻松管理网站的 SSL 证书，再也不用担心证书过期问题。

![CertGuard Dashboard](./docs/images/dashboard.png)

## ✨ 特性

- 🔍 **自动检测** - 定时检测所有域名的 SSL 证书状态
- 🔔 **智能告警** - 证书即将过期时自动发送提醒（邮件/钉钉/企业微信）
- 👥 **用户权限** - 支持多用户协作，管理员/普通用户角色
- 📊 **可视化仪表盘** - 清晰展示证书状态分布
- 🔐 **安全可靠** - 不存储证书私钥，JWT 认证
- 🐳 **Docker 部署** - 支持一键 Docker 部署

## 🚀 快速开始

### 前置要求

- Python 3.10+
- Node.js 18+
- SQLite（内置）或 PostgreSQL（生产环境）

### 本地开发

#### 1. 克隆项目

```bash
git clone https://github.com/Lucas-WHub/certguard.git
cd certguard
```

#### 2. 启动后端

```bash
cd backend

# 创建虚拟环境
python -m venv venv
source venv/bin/activate  # Linux/Mac
# 或 venv\Scripts\activate  # Windows

# 安装依赖
pip install -r requirements.txt

# 启动服务
python main.py
```

后端服务将在 http://localhost:8000 启动

#### 3. 启动前端

```bash
cd frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

前端应用将在 http://localhost:5173 启动

### Docker 部署

```bash
# 使用 Docker Compose
docker-compose up -d
```

## 📖 使用文档

- [功能介绍](./docs/features.md)
- [API 文档](./docs/api.md)
- [部署指南](./docs/deployment.md)
- [常见问题](./docs/faq.md)

## 🏗️ 技术栈

### 后端

- **框架**: FastAPI
- **数据库**: SQLite / PostgreSQL
- **认证**: JWT
- **任务调度**: APScheduler
- **证书检测**: cryptography

### 前端

- **框架**: React 18 + TypeScript
- **UI**: Tailwind CSS + shadcn/ui
- **状态管理**: Zustand
- **图表**: Recharts
- **构建工具**: Vite

## 🧪 测试

```bash
# 后端测试
cd backend
pytest tests/

# 前端测试
cd frontend
npm test
```

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'Add some amazing feature'`)
4. 推送分支 (`git push origin feature/amazing-feature`)
5. 打开 Pull Request

## 📝 许可证

本项目基于 MIT 许可证开源 - 查看 [LICENSE](./LICENSE) 了解详情。

## 🙏 致谢

- [Let's Encrypt](https://letsencrypt.org/) - 免费 SSL 证书
- [FastAPI](https://fastapi.tiangolo.com/) - 优秀的 Python Web 框架
- [React](https://reactjs.org/) - 声明式 UI 库

---

<p align="center">Made with ❤️ by CertGuard Team</p>
