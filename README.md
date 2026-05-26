# Vibe Coding Studio

用 AI 对话的方式创建 Flutter App，自动读写代码、编译、打包 APK。

## 快速开始

```bash
# 1. 安装依赖
cd server && npm install

# 2. 配置 API Key
copy .env.example .env
# 编辑 .env，填入你的 API Key

# 3. 构建前端
cd client && flutter build web

# 4. 启动
cd server && npm run dev
# 打开 http://localhost:PORT
```

## 功能

- 聊天驱动编程：描述你想要什么，AI 自动创建 Flutter 项目
- 自动读写文件、编辑代码
- 编译检查和自动修复错误
- 一键导出 APK
- Web 预览

## 要求

- Node.js >= 20
- Flutter SDK >= 3.24
