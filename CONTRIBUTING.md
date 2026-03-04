# 贡献指南

感谢您对 CertGuard 项目的兴趣！欢迎贡献代码。

## 🤝 如何贡献

### 报告 Bug

1. 搜索现有 Issue 确认是否已有人报告
2. 创建新的 Issue，包含：
   - 清晰的标题和描述
   - 复现步骤
   - 预期 vs 实际行为
   - 环境信息

### 提出新功能

1. 搜索现有 Issue 和 Discussion
2. 创建 Feature Request，说明：
   - 解决的问题
   - 建议的解决方案
   - 替代方案

### 提交代码

1. Fork 本仓库
2. 克隆到本地：
   ```bash
   git clone https://github.com/certguard/certguard.git
   ```
3. 创建功能分支：
   ```bash
   git checkout -b feature/your-feature
   ```
4. 进行开发并提交：
   ```bash
   git commit -m "Add: your feature description"
   ```
5. 推送并创建 PR：
   ```bash
   git push origin feature/your-feature
   ```

## 📋 编码规范

### 后端 (Python)

- 遵循 [PEP 8](https://www.python.org/dev/peps/pep-0008/)
- 使用类型注解
- 添加 docstring
- 单元测试覆盖率 > 80%

### 前端 (TypeScript/React)

- 遵循 ESLint 配置
- 使用函数式组件和 Hooks
- 组件命名清晰
- 添加必要的注释

## 🧪 测试要求

- 后端：所有新增功能需添加单元测试
- 前端：关键组件需添加测试

## 📝 提交信息规范

使用 [Conventional Commits](https://www.conventionalcommits.org/)：

```
feat: add new feature
fix: fix a bug
docs: documentation changes
style: code style changes
refactor: code refactoring
test: add tests
chore: maintenance
```

## 💬 社区

- 📧 邮箱：contact@certguard.io
- 💬 讨论：https://github.com/certguard/certguard/discussions

感谢您的贡献！🎉
