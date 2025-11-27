# Next.js + Supabase 项目开发模板

基于 WedoCRM 项目提炼的企业级全栈开发框架模板。

## 🎯 模板概述

本模板提供了一套完整的企业级应用开发框架，包含：
- 🔐 完整的用户认证系统（登录/注册/权限管理）
- 📊 现代化的前端架构（Next.js 15 + React 19 + TypeScript）
- 🗄️ 完善的后端架构（Supabase + PostgreSQL）
- 🎨 优雅的UI系统（TailwindCSS + shadcn/ui）
- 📝 规范的开发文档体系
- 🧪 完整的测试方案

## 📁 模板目录结构

```
project-template/
├── README.md                          # 模板说明
├── docs/                              # 文档目录
│   ├── 01_需求文档示例.md             # 需求分析模板
│   ├── 02_开发文档示例.md             # 开发指南模板
│   ├── 03_任务管理文档示例.md         # 任务管理模板
│   └── 04_编码规则.md                 # 编码规范
├── auth/                              # 认证系统
│   ├── login-page-template.tsx        # 登录页面模板
│   ├── register-page-template.tsx     # 注册页面模板
│   └── auth-config.md                 # 认证配置说明
├── components/                        # 组件模板
│   ├── list-page-template.tsx         # 列表页面模板
│   ├── form-page-template.tsx         # 表单页面模板
│   └── components-guide.md            # 组件开发指南
└── database/                          # 数据库模板
    ├── migration-template.sql         # 数据库迁移模板
    └── seed-template.sql              # 种子数据模板
```

## 🚀 技术栈

### 前端
- **框架**: Next.js 15 (App Router)
- **UI库**: React 19
- **语言**: TypeScript
- **样式**: TailwindCSS + shadcn/ui
- **状态管理**: React Hooks
- **图标**: Lucide React

### 后端
- **BaaS**: Supabase
- **数据库**: PostgreSQL
- **认证**: Supabase Auth
- **存储**: Supabase Storage
- **实时**: Supabase Realtime

### 开发工具
- **包管理**: npm/yarn
- **代码规范**: ESLint + Prettier
- **版本控制**: Git
- **测试**: Playwright (E2E)

## 📖 使用指南

### 1. 阅读文档
按顺序阅读 `docs/` 目录下的文档：
1. 需求文档示例 - 学习如何编写需求文档
2. 开发文档示例 - 了解开发流程和规范
3. 任务管理文档示例 - 掌握项目管理方法
4. 编码规则 - 遵循统一的编码规范

### 2. 搭建认证系统
参考 `auth/` 目录：
- 配置 Supabase 认证
- 实现登录/注册页面
- 设置权限控制

### 3. 开发业务功能
使用 `components/` 中的模板：
- 列表页面：展示数据列表
- 表单页面：数据录入和编辑

### 4. 数据库设计
参考 `database/` 模板：
- 编写数据库迁移文件
- 创建种子数据

## 🎓 最佳实践

### 代码组织
- 按功能模块组织代码
- 组件职责单一
- 复用通用逻辑

### 命名规范
- 文件名: kebab-case
- 组件名: PascalCase
- 函数名: camelCase
- 常量名: UPPER_SNAKE_CASE

### Git提交
- 使用语义化提交信息
- feat: 新功能
- fix: 修复bug
- docs: 文档更新
- refactor: 重构
- test: 测试

## 📚 学习资源

- [Next.js 文档](https://nextjs.org/docs)
- [Supabase 文档](https://supabase.com/docs)
- [TailwindCSS 文档](https://tailwindcss.com/docs)
- [shadcn/ui 文档](https://ui.shadcn.com/)

## 🤝 贡献指南

欢迎提交改进建议和问题反馈。

## 📄 许可证

MIT License
