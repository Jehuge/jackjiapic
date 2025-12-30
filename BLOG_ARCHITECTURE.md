# 构建可扩展的摄影作品集：架构与设计

在这篇文章中，我们将深入探讨我个人摄影作品集的架构设计。我们的目标是构建一个不仅视觉效果惊艳，而且性能卓越、易于管理的系统。

## 1. 系统架构概览

系统采用经典的前后端分离架构，以便于独立扩展和开发。我们使用专门的对象存储服务 (OSS) 来处理大容量的媒体资源，从而保持应用服务器的轻量级。

```mermaid
graph TD
    User[用户 / 浏览器] -->|HTTP 请求| Frontend[React 前端]
    Frontend -->|API 调用 / JSON| Backend[Express 后端]
    
    subgraph "服务端"
        Backend -->|查询/验证| DB[(MySQL 数据库)]
        Backend -->|上传/删除| OSS[阿里云 OSS 存储]
    end
    
    Frontend -.->|直接加载图片| OSS
```

**核心组件：**
- **客户端**：基于 React 构建的单页应用 (SPA)。
- **API 服务器**：RESTful API 处理身份验证、数据库操作并协调文件上传。
- **数据库**：存储元数据（标题、描述、EXIF 信息）以及 OSS 文件引用。
- **存储**：阿里云 OSS 用于存储实际的高分辨率图片文件。

## 2. 前端组件设计

前端设计的核心是沉浸感。我们采用了瀑布流布局，以尊重原始照片的宽高比。

```mermaid
graph TD
    App --> Router
    Router --> Layout
    
    subgraph "页面 Pages"
        Layout --> Gallery[画廊页面]
        Layout --> Admin[管理后台]
        Layout --> Login[登录页]
    end
    
    subgraph "核心组件 Core Components"
        Gallery --> MasonryGrid[瀑布流网格]
        MasonryGrid --> PhotoCard[照片卡片]
        PhotoCard -->|点击| Lightbox[灯箱查看器]
    end
    
    subgraph "数据层 Data Layer"
        Gallery -->|获取数据| Hooks[自定义 Hooks]
    end
```

## 3. 图片上传流水线

系统中通过最复杂的部分之一是图片上传流水线。我们不仅仅是保存文件，还会提取元数据并对其进行优化。

```mermaid
sequenceDiagram
    participant Admin as 管理员
    participant Server as Express 服务器
    participant Sharp as 图片处理器
    participant OSS as 阿里云 OSS
    participant DB as MySQL 数据库

    Admin->>Server: POST /api/upload (图片文件)
    activate Server
    
    Note over Server: Multer 处理临时存储
    
    Server->>Sharp: 处理图片 (调整大小/压缩)
    Sharp-->>Server: 优化后的 Buffer
    
    Server->>Server: 提取 EXIF 数据 (ISO, 镜头信息等)
    
    Server->>OSS: PutObject(优化后的图片)
    activate OSS
    OSS-->>Server: 200 OK (公开访问 URL)
    deactivate OSS
    
    Server->>DB: INSERT INTO photos (url, exif, metadata)
    activate DB
    DB-->>Server: 成功
    deactivate DB
    
    Server-->>Admin: 201 Created (创建成功)
    deactivate Server
```

## 4. 为什么选择这个技术栈？

- **React & Vite**：极快的开发周期和优化的生产构建。
- **TailwindCSS**：无需离开 JSX 即可快速开发 UI。
- **MySQL**：关系型数据结构非常适合结构化的照片元数据。
- **Ali-OSS**：将存储卸载到云端意味着服务器可以在最小配置下运行，而无需担心 4K 照片的磁盘空间占用。

这种架构确保了即使作品集增长到数千张高分辨率照片，网站依然能保持极快的响应速度。
