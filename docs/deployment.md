# CertGuard 部署指南

## 本地部署

### 后端部署

```bash
cd backend

# 创建虚拟环境
python -m venv venv
source venv/bin/activate

# 安装依赖
pip install -r requirements.txt

# 配置环境变量（可选）
export SECRET_KEY=your-secret-key
export DATABASE_URL=sqlite:///certguard.db

# 启动服务
python main.py
```

服务将在 http://localhost:8000 启动

### 前端部署

```bash
cd frontend

# 安装依赖
npm install

# 构建生产版本
npm run build

# 构建产物在 dist 目录
```

## Docker 部署

### 1. 创建 Dockerfile

#### 后端 Dockerfile
```dockerfile
FROM python:3.10-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["python", "main.py"]
```

#### 前端 Dockerfile
```dockerfile
FROM node:18-alpine as build

WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
```

### 2. 使用 Docker Compose

```yaml
version: '3.8'

services:
  backend:
    build: ./backend
    ports:
      - "8000:8000"
    volumes:
      - ./data:/app/data
    environment:
      - DATABASE_URL=sqlite:///app/data/certguard.db

  frontend:
    build: ./frontend
    ports:
      - "80:80"
    depends_on:
      - backend
```

### 3. 启动

```bash
docker-compose up -d
```

## 生产环境部署

### 使用 Nginx 反向代理

```nginx
server {
    listen 80;
    server_name certguard.example.com;

    location / {
        root /var/www/certguard/dist;
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### 使用 Systemd 后端服务

```ini
[Unit]
Description=CertGuard Backend
After=network.target

[Service]
User=www-data
WorkingDirectory=/opt/certguard/backend
ExecStart=/opt/certguard/backend/venv/bin/python main.py
Restart=always

[Install]
WantedBy=multi-user.target
```

## 环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| SECRET_KEY | JWT 密钥 | 自动生成 |
| DATABASE_URL | 数据库连接 | sqlite:///certguard.db |
| SMTP_HOST | 邮件服务器 | - |
| SMTP_PORT | 邮件端口 | 587 |
| SMTP_USER | 邮件用户名 | - |
| SMTP_PASSWORD | 邮件密码 | - |

## 备份

```bash
# 备份数据库
cp certguard.db certguard.db.backup

# 备份配置
tar -czf config-backup.tar.gz .env
```
