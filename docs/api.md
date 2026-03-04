# CertGuard API 文档

Base URL: `http://localhost:8000`

## 认证接口

### 用户注册
```
POST /api/auth/register
Content-Type: application/json

{
  "username": "string",
  "email": "user@example.com",
  "password": "string"
}
```

### 用户登录
```
POST /api/auth/login
Content-Type: application/json

{
  "username": "string",
  "password": "string"
}
```

响应：
```json
{
  "access_token": "eyJ...",
  "refresh_token": "eyJ...",
  "token_type": "bearer",
  "user": {
    "id": 1,
    "username": "admin",
    "email": "admin@example.com",
    "role": "admin"
  }
}
```

### 邮箱验证
```
POST /api/auth/verify/{token}
```

### 刷新 Token
```
POST /api/auth/refresh
Content-Type: application/json

{
  "refresh_token": "eyJ..."
}
```

### 获取当前用户
```
GET /api/auth/me
Authorization: Bearer {access_token}
```

## 域名管理

### 获取域名列表
```
GET /api/domains
Authorization: Bearer {access_token}
```

### 添加域名
```
POST /api/domains
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "domain": "example.com"
}
```

### 获取域名详情
```
GET /api/domains/{id}
Authorization: Bearer {access_token}
```

### 删除域名
```
DELETE /api/domains/{id}
Authorization: Bearer {access_token}
```

### 手动检测证书
```
POST /api/domains/{id}/detect
Authorization: Bearer {access_token}
```

## 证书检测

### 检测域名证书
```
GET /api/cert/{domain}
```

### 批量检测
```
POST /api/cert/batch
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "domains": ["example.com", "test.com"]
}
```

## 告警管理

### 获取告警记录
```
GET /api/alerts
Authorization: Bearer {access_token}
```

### 测试 Webhook
```
POST /api/alerts/webhook/test
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "url": "https://oapi.dingtalk.com/robot/send?access_token=..."
}
```

## 设置

### 获取告警设置
```
GET /api/settings
Authorization: Bearer {access_token}
```

### 更新告警设置
```
PUT /api/settings
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "warn_days": [30, 14, 7, 1],
  "webhook_enabled": true,
  "webhook_url": "https://..."
}
```

## 统计

### 获取统计数据
```
GET /api/stats
Authorization: Bearer {access_token}
```

## 管理员接口

### 用户列表
```
GET /api/admin/users
Authorization: Bearer {access_token} (Admin only)
```

### 更新用户
```
PUT /api/admin/users/{id}
Authorization: Bearer {access_token} (Admin only)
Content-Type: application/json

{
  "role": "admin",
  "is_active": true
}
```

### 删除用户
```
DELETE /api/admin/users/{id}
Authorization: Bearer {access_token} (Admin only)
```
