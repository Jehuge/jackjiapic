# 个人摄影作品集项目

这是一个全功能的摄影作品展示解决方案，拥有高性能的 React 前端和稳健的 Node.js/Express 后端。本项目旨在无缝管理和展示高质量摄影作品，并具备自动提取 EXIF 数据和集成云存储的功能。

## 功能特性

- **响应式瀑布流画廊**：美观自适应的布局，完美展示图片。
- **EXIF 数据提取**：自动提取并显示相机参数（ISO、快门速度、光圈、相机型号）。
- **云存储集成**：集成阿里云 OSS，提供可靠的图片托管服务。
- **图片优化**：服务端使用 `sharp` 进行图片处理和优化。
- **安全上传**：带有身份验证的管理后台，用于内容管理。
- **现代 UI/UX**：使用 Framer Motion 实现流畅的过渡和交互动画。

## 技术栈

### 前端 (`/photo-portfolio`)
- **核心**：React 18, Vite
- **样式**：TailwindCSS, PostCSS
- **动画**：Framer Motion
- **路由**：React Router DOM
- **工具库**：EXIF.js, React Image Lightbox

### 后端 (`/server`)
- **运行环境**：Node.js
- **框架**：Express.js
- **数据库**：MySQL (使用 `mysql2`)
- **存储**：Ali-OSS (阿里云对象存储)
- **处理**：Multer (上传处理), Sharp (图片优化)
- **安全**：Express Session, SVG Captcha, CORS

## 快速开始

### 前提条件
- Node.js (v16+)
- MySQL 数据库
- 阿里云 OSS Bucket

### 安装步骤

#### 1. 后端设置
```bash
cd server
npm install
```

在 `server` 目录下创建 `.env` 文件：
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=www_jackjiapic_photos
OSS_REGION=oss-cn-hangzhou
OSS_ACCESS_KEY_ID=your_id
OSS_ACCESS_KEY_SECRET=your_secret
OSS_BUCKET=your_bucket
SESSION_SECRET=your_secret_key
```

启动服务器：
```bash
npm start
```

#### 2. 前端设置
```bash
cd photo-portfolio
npm install
```

启动开发服务器：
```bash
npm run dev
```

## 数据库 Schema
项目使用简单的数据库结构，主要围绕 `photos` 表。请确保您的数据库已使用提供的 `www_jackjiapic_photos.sql` 文件（如果有）进行初始化，或创建一个支持以下字段的表：
- `id`, `filename`, `url`, `title`, `description`
- `exif_data` (JSON 或 ISO, f-stop 等独立字段)
- `created_at`
