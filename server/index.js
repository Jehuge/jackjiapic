require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const sharp = require('sharp');
const OSS = require('ali-oss');
const mysql = require('mysql2/promise');
const path = require('path');
const fs = require('fs');
const ExifParser = require('exif-parser');
const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);
const session = require('express-session');
const svgCaptcha = require('svg-captcha');

// 直接设置环境变量（如果环境变量不存在）
if (!process.env.ADMIN_USERNAME) {
  process.env.ADMIN_USERNAME = 'admin';
}
if (!process.env.ADMIN_PASSWORD) {
  process.env.ADMIN_PASSWORD = 'tjq666';
}
if (!process.env.SESSION_SECRET) {
  process.env.SESSION_SECRET = 'jackjiapic-admin-secret-key';
}

const app = express();
app.use(cors({
  origin: true, // 允许所有来源
  credentials: true // 允许跨域携带cookie
}));
app.use(express.json());

// 添加会话管理
app.use(session({
  secret: process.env.SESSION_SECRET || 'jackjiapic-admin-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production', // 生产环境下使用HTTPS
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 1天
  }
}));

// 添加API缓存控制中间件 - 对不同路径应用不同的缓存策略
app.use('/api', (req, res, next) => {
  const path = req.path;

  // 图片相关API启用缓存
  if (path.includes('/photos')) {
    // 图片列表数据缓存5分钟，图片资源缓存一周
    if (path.includes('/sized')) {
      // 图片资源缓存一周
      res.set('Cache-Control', 'public, max-age=604800');
      res.set('Expires', new Date(Date.now() + 604800000).toUTCString());
    } else {
      // 图片列表数据缓存5分钟，减少重复请求
      res.set('Cache-Control', 'public, max-age=300');
      res.set('Expires', new Date(Date.now() + 300000).toUTCString());
    }
  } else {
    // 其他API数据禁用缓存，确保实时数据
    res.set('Cache-Control', 'no-cache, no-store, must-revalidate, private');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    res.set('Surrogate-Control', 'no-store');
  }
  next();
});

// 优化: 添加智能ETag生成，根据内容类型决定是否需要强制刷新
app.use('/api', (req, res, next) => {
  const path = req.path;
  const originalSend = res.send;

  res.send = function (body) {
    // 对图片相关API使用稳定ETag
    if (path.includes('/photos')) {
      // 为图片相关API生成稳定的ETag，基于请求参数和内容长度
      if (body && typeof body === 'object') {
        const queryString = req.url.split('?')[1] || '';
        const contentLength = JSON.stringify(body).length;
        // 生成基于路径、参数和内容的稳定hash
        const hashInput = path + queryString + contentLength;
        const hash = hashInput.split('').reduce((a, b) => {
          a = ((a << 5) - a) + b.charCodeAt(0);
          return a & a;
        }, 0);
        const etag = `W/"${Math.abs(hash).toString(36)}"`;
        res.set('ETag', etag);
      }
    } else {
      // 其他API数据生成随机ETag，确保获取最新数据
      const etag = `W/"${Date.now().toString(36)}-${Math.random().toString(36).substr(2, 9)}"`;
      res.set('ETag', etag);
    }

    // 添加时间戳头，帮助调试缓存问题
    res.set('X-Response-Time', new Date().toISOString());
    return originalSend.call(this, body);
  };
  next();
});

// OSS配置（请替换为你的真实信息）
const client = new OSS({
  region: process.env.OSS_REGION,
  accessKeyId: process.env.OSS_ACCESS_KEY_ID,
  accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET,
  bucket: process.env.OSS_BUCKET,
});

// MySQL配置（请替换为你的真实信息）
const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
});
// });
// Multer本地存储
const upload = multer({ dest: 'uploads/' });

// 视频处理临时文件夹
const videoTempDir = path.join(__dirname, '../ffmpeg_temp');
if (!fs.existsSync(videoTempDir)) {
  fs.mkdirSync(videoTempDir, { recursive: true });
}

// 设置大文件上传的multer配置
const videoUpload = multer({
  dest: videoTempDir,
  limits: { fileSize: 500 * 1024 * 1024 } // 500MB限制
});

// 生成视频缩略图
async function generateVideoThumbnail(videoPath, outputPath) {
  try {
    await execAsync(`ffmpeg -i "${videoPath}" -ss 00:00:01 -vframes 1 -vf "scale=480:-2" "${outputPath}"`);
    return true;
  } catch (error) {
    console.error('生成缩略图失败:', error.message);
    return false;
  }
}

// 压缩视频
async function compressVideo(videoPath, outputPath) {
  try {
    // 修改缩放参数，确保高度是偶数
    await execAsync(`ffmpeg -i "${videoPath}" -vf "scale=720:-2,scale=trunc(iw/2)*2:trunc(ih/2)*2" -c:v libx264 -crf 23 -preset medium -c:a aac -b:a 128k "${outputPath}"`);

    // 验证输出文件是否有效
    const stats = fs.statSync(outputPath);
    if (stats.size === 0) {
      throw new Error('压缩后的视频文件大小为0，压缩失败');
    }

    return true;
  } catch (error) {
    console.error('压缩视频失败:', error.message);
    // 如果输出文件存在但可能不完整，删除它
    if (fs.existsSync(outputPath)) {
      try {
        fs.unlinkSync(outputPath);
      } catch (unlinkErr) {
        console.error('删除不完整的压缩视频文件失败:', unlinkErr.message);
      }
    }
    return false;
  }
}

// 同步视频列表，从数据库检查并处理缺少缩略图和压缩版的视频
app.post('/api/sync-videos', async (req, res) => {
  try {
    console.log('开始同步视频...');

    // 处理结果统计
    const result = {
      added: 0,
      skipped: 0,
      deleted: 0,
      processed: 0,
      updated: 0,
      newVideos: [],
      deletedIds: [],
      updatedVideos: []
    };

    // 1. 从OSS获取所有视频文件列表
    console.log('从OSS获取视频文件列表...');
    const ossPrefix = 'video/';
    let allOssObjects = [];
    let continuationToken = null;

    // 获取所有OSS对象
    do {
      console.log(`正在从OSS获取文件列表, prefix=${ossPrefix}, marker=${continuationToken || 'null'}`);
      // 列举OSS对象，限制在video文件夹下
      const listResult = await client.list({
        'max-keys': 1000,
        marker: continuationToken,
        prefix: ossPrefix
      });

      console.log(`获取到 ${listResult.objects?.length || 0} 个OSS对象`);

      continuationToken = listResult.nextMarker;
      if (listResult.objects && listResult.objects.length > 0) {
        allOssObjects = [...allOssObjects, ...listResult.objects];
      }

    } while (continuationToken);

    console.log(`总共获取到 ${allOssObjects.length} 个OSS对象`);

    // 提取原始视频（排除缩略图和压缩版本）
    const originalVideos = allOssObjects.filter(item => {
      const name = item.name;
      const isVideo = /\.(mp4|mov|avi|wmv|flv|mkv)$/i.test(name);
      const isOriginal = !name.includes('thumb_') && !name.includes('compressed_');
      const inVideoFolder = name.startsWith(ossPrefix);

      return inVideoFolder && isOriginal && isVideo;
    });

    console.log(`过滤出 ${originalVideos.length} 个原始视频文件`);

    // 2. 从数据库获取所有视频记录
    const [allVideos] = await db.query('SELECT id, title, url, thumbnail_url, compressed_url, meta FROM videos');
    console.log(`数据库中共有 ${allVideos.length} 个视频记录`);
    result.totalRecords = allVideos.length;

    // 创建URL映射，用于快速查找视频是否已在数据库中
    const existingUrlMap = new Map();
    for (const video of allVideos) {
      if (video.url) {
        existingUrlMap.set(video.url, video);
      }
    }

    // 3. 检查OSS中不存在但数据库中存在的视频，从数据库中删除
    for (const video of allVideos) {
      try {
        console.log(`检查视频记录是否存在于OSS: ID=${video.id}, 标题=${video.title}`);
        result.processed++;

        // 检查原视频是否存在于OSS
        if (!video.url) {
          console.log(`视频ID=${video.id} 缺少URL，跳过`);
          result.skipped++;
          continue;
        }

        // 从URL中提取OSS对象名称
        let objectName;
        try {
          objectName = new URL(video.url).pathname.substring(1);
          console.log(`检查OSS对象: ${objectName}`);

          // 检查视频是否存在于OSS
          try {
            await client.head(objectName);
          } catch (ossErr) {
            if (ossErr.code === 'NoSuchKey' || ossErr.status === 404) {
              // 视频不存在于OSS，从数据库删除记录
              console.log(`视频不存在于OSS，将删除记录: ID=${video.id}`);
              await db.query('DELETE FROM videos WHERE id = ?', [video.id]);
              result.deleted++;
              result.deletedIds.push(video.id);
              continue;
            }
          }
        } catch (urlErr) {
          console.error(`解析URL失败: ${video.url}`, urlErr.message);
          result.skipped++;
          continue;
        }

        // 检查是否需要处理
        const needsThumbnail = !video.thumbnail_url || video.thumbnail_url === 'null';
        const needsCompressed = !video.compressed_url || video.compressed_url === 'null';
        const needsMeta = !video.meta || video.meta === 'null' || video.meta === '{}';

        // 如果不需要处理，跳过
        if (!needsThumbnail && !needsCompressed && !needsMeta) {
          console.log(`视频ID=${video.id} 已有缩略图和压缩版，跳过处理`);
          result.skipped++;
          continue;
        }

        // 需要处理，下载并处理视频
        console.log(`视频ID=${video.id} 需要处理: 缩略图=${needsThumbnail}, 压缩版=${needsCompressed}, 元数据=${needsMeta}`);
        await processVideo(video, objectName, updateExistingVideo, result);

      } catch (videoErr) {
        console.error(`处理视频记录错误: ID=${video.id}, ${videoErr.message}`);
        result.skipped++;
      }
    }

    // 4. 处理OSS中存在但数据库中不存在的新视频
    console.log('处理OSS中的新视频...');
    for (const ossVideo of originalVideos) {
      try {
        // 检查视频是否已在数据库中
        if (existingUrlMap.has(ossVideo.url)) {
          console.log(`视频已在数据库中，跳过: ${ossVideo.name}`);
          continue;
        }

        console.log(`发现新视频: ${ossVideo.name}`);

        // 提取文件名作为标题
        const filename = ossVideo.name.split('/').pop();
        const title = path.parse(filename).name;

        // 创建新视频记录对象
        const newVideo = {
          title: title,
          description: '',
          url: ossVideo.url
        };

        // 处理新视频
        await processVideo(newVideo, ossVideo.name, addNewVideo, result);

      } catch (ossVideoErr) {
        console.error(`处理OSS视频错误: ${ossVideo.name}, ${ossVideoErr.message}`);
      }
    }

    console.log(`视频同步完成: 新增=${result.added}, 更新=${result.updated}, 跳过=${result.skipped}, 删除=${result.deleted}`);

    res.json({
      success: true,
      message: `视频同步完成，新增${result.added}个视频，更新${result.updated}个视频，删除${result.deleted}个已不存在视频，跳过${result.skipped}个已存在视频`,
      result
    });
  } catch (err) {
    console.error('同步视频失败:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// 处理视频（下载、生成缩略图和压缩版本）
async function processVideo(video, objectName, saveCallback, result) {
  // 提取文件名信息
  const filename = objectName.split('/').pop();
  const filenameBase = path.parse(filename).name;
  const fileExt = path.extname(filename);

  // 创建临时目录
  if (!fs.existsSync(videoTempDir)) {
    fs.mkdirSync(videoTempDir, { recursive: true });
  }

  // 临时文件路径
  const tempVideoPath = path.join(videoTempDir, `orig_${filenameBase}${fileExt}`);
  const tempThumbPath = path.join(videoTempDir, `thumb_${filenameBase}.jpg`);
  const tempCompressedPath = path.join(videoTempDir, `compressed_${filenameBase}.mp4`);

  // 从OSS下载视频
  console.log(`下载视频: ${objectName}`);
  let videoBuffer;
  try {
    const ossResult = await client.get(objectName);
    videoBuffer = ossResult.content;
    fs.writeFileSync(tempVideoPath, videoBuffer);
    console.log(`视频下载成功: ${tempVideoPath}`);
  } catch (downloadErr) {
    console.error(`下载视频失败: ${downloadErr.message}`);
    return false;
  }

  // 需要更新的字段
  const updateFields = {};
  let updateNeeded = false;

  // 提取元数据
  const needsMeta = !video.meta || video.meta === 'null' || video.meta === '{}';
  if (needsMeta) {
    try {
      console.log(`提取视频元数据`);
      const { stdout } = await execAsync(`ffprobe -v quiet -print_format json -show_format -show_streams "${tempVideoPath}"`);
      const metaData = JSON.parse(stdout);

      updateFields.meta = JSON.stringify(metaData);
      updateNeeded = true;
      console.log(`元数据提取成功`);
    } catch (metaErr) {
      console.error(`提取元数据失败: ${metaErr.message}`);
    }
  }

  // 生成缩略图
  const needsThumbnail = !video.thumbnail_url || video.thumbnail_url === 'null';
  if (needsThumbnail) {
    try {
      console.log(`生成缩略图: ${tempThumbPath}`);
      await generateVideoThumbnail(tempVideoPath, tempThumbPath);

      if (fs.existsSync(tempThumbPath)) {
        // 构建OSS路径
        const thumbnailName = `video/thumb_${filenameBase}.jpg`;

        // 上传到OSS
        console.log(`上传缩略图: ${thumbnailName}`);
        const thumbResult = await client.put(thumbnailName, tempThumbPath);
        const thumbnailUrl = thumbResult.url;
        console.log(`缩略图上传成功: ${thumbnailUrl}`);

        // 更新字段
        updateFields.thumbnail_url = thumbnailUrl;
        updateNeeded = true;
      }
    } catch (thumbErr) {
      console.error(`生成缩略图失败: ${thumbErr.message}`);
    }
  }

  // 生成压缩版本
  const needsCompressed = !video.compressed_url || video.compressed_url === 'null';
  if (needsCompressed) {
    try {
      console.log(`生成压缩版本: ${tempCompressedPath}`);
      const compressionSuccess = await compressVideo(tempVideoPath, tempCompressedPath);

      if (compressionSuccess && fs.existsSync(tempCompressedPath)) {
        // 检查压缩文件大小
        const stats = fs.statSync(tempCompressedPath);
        if (stats.size > 0) {
          // 构建OSS路径
          const compressedName = `video/compressed_${filenameBase}.mp4`;

          // 上传到OSS
          console.log(`上传压缩版本: ${compressedName}`);
          const compressResult = await client.put(compressedName, tempCompressedPath);
          const compressedUrl = compressResult.url;
          console.log(`压缩版本上传成功: ${compressedUrl}`);

          // 更新字段
          updateFields.compressed_url = compressedUrl;
          updateNeeded = true;
        } else {
          console.error('压缩视频文件大小为0，跳过上传');
        }
      } else {
        console.error('压缩视频失败，跳过上传');
      }
    } catch (compressErr) {
      console.error(`生成压缩版本失败: ${compressErr.message}`);
    }
  }

  // 清理临时文件
  try {
    if (fs.existsSync(tempVideoPath)) fs.unlinkSync(tempVideoPath);
    if (fs.existsSync(tempThumbPath)) fs.unlinkSync(tempThumbPath);
    if (fs.existsSync(tempCompressedPath)) fs.unlinkSync(tempCompressedPath);
    console.log(`临时文件清理完成`);
  } catch (cleanErr) {
    console.error(`清理临时文件失败: ${cleanErr.message}`);
  }

  // 保存到数据库
  if (updateNeeded) {
    // 调用回调函数保存数据
    await saveCallback(video, updateFields, result);
    return true;
  }

  return false;
}

// 添加新视频到数据库
async function addNewVideo(video, fields, result) {
  try {
    console.log(`添加新视频到数据库: ${video.title}`);

    // 合并视频信息和更新字段
    const videoData = {
      title: video.title,
      description: video.description || '',
      url: video.url,
      thumbnail_url: fields.thumbnail_url || null,
      compressed_url: fields.compressed_url || null,
      meta: fields.meta || null
    };

    // 插入数据库
    const [insertResult] = await db.query(
      'INSERT INTO videos (title, description, url, thumbnail_url, compressed_url, meta) VALUES (?, ?, ?, ?, ?, ?)',
      [videoData.title, videoData.description, videoData.url, videoData.thumbnail_url, videoData.compressed_url, videoData.meta]
    );

    // 更新结果统计
    result.added++;
    result.newVideos.push({
      id: insertResult.insertId,
      title: videoData.title,
      has_thumbnail: !!videoData.thumbnail_url,
      has_compressed: !!videoData.compressed_url
    });

    console.log(`新视频添加成功: ID=${insertResult.insertId}, 标题=${videoData.title}`);
    return true;
  } catch (dbErr) {
    console.error(`添加新视频失败: ${dbErr.message}`);
    return false;
  }
}

// 更新现有视频记录
async function updateExistingVideo(video, fields, result) {
  try {
    console.log(`更新视频记录: ID=${video.id}`);

    // 构建更新SQL
    const updateFields = [];
    const updateValues = [];

    // 添加需要更新的字段
    for (const [key, value] of Object.entries(fields)) {
      updateFields.push(`${key} = ?`);
      updateValues.push(value);
    }

    // 添加更新时间和ID
    updateFields.push('updated_at = CURRENT_TIMESTAMP');
    updateValues.push(video.id);

    // 执行更新
    await db.query(
      `UPDATE videos SET ${updateFields.join(', ')} WHERE id = ?`,
      updateValues
    );

    // 更新结果统计
    result.updated++;
    result.updatedVideos.push({
      id: video.id,
      title: video.title || '',
      has_thumbnail: !!fields.thumbnail_url || !!video.thumbnail_url,
      has_compressed: !!fields.compressed_url || !!video.compressed_url
    });

    console.log(`视频记录更新成功: ID=${video.id}`);
    return true;
  } catch (updateErr) {
    console.error(`更新视频记录失败: ${updateErr.message}`);
    return false;
  }
}

// 上传视频接口
app.post('/api/upload-video', videoUpload.single('video'), async (req, res) => {
  try {
    const { title, description } = req.body;
    const file = req.file;

    if (!file) return res.status(400).json({ error: '缺少视频文件' });

    // 生成文件路径
    const thumbnailPath = path.join(videoTempDir, `thumb_${file.filename}.jpg`);
    const compressedPath = path.join(videoTempDir, `compressed_${file.filename}.mp4`);
    const fileExt = path.extname(file.originalname) || '.mp4';

    // 生成缩略图和压缩视频
    await Promise.all([
      generateVideoThumbnail(file.path, thumbnailPath),
      compressVideo(file.path, compressedPath)
    ]);

    // 上传到OSS
    const ossBasePath = 'video';
    const timestamp = Date.now();
    const originalName = path.parse(file.originalname).name;

    const videoOssPath = `${ossBasePath}/${timestamp}_${originalName}${fileExt}`;
    const thumbOssPath = `${ossBasePath}/thumb_${timestamp}_${originalName}.jpg`;
    const compressedOssPath = `${ossBasePath}/compressed_${timestamp}_${originalName}.mp4`;

    // 上传原视频、缩略图和压缩视频到OSS
    const [videoResult, thumbResult, compressedResult] = await Promise.all([
      client.put(videoOssPath, file.path),
      fs.existsSync(thumbnailPath) ? client.put(thumbOssPath, thumbnailPath) : Promise.resolve(null),
      fs.existsSync(compressedPath) ? client.put(compressedOssPath, compressedPath) : Promise.resolve(null)
    ]);

    // 提取视频元信息
    let metaData = {};
    try {
      const { stdout } = await execAsync(`ffprobe -v quiet -print_format json -show_format -show_streams "${file.path}"`);
      metaData = JSON.parse(stdout);
    } catch (error) {
      console.error('提取视频元信息失败:', error);
    }

    // 保存到数据库
    await db.query(
      'INSERT INTO videos (title, description, url, thumbnail_url, compressed_url, meta) VALUES (?, ?, ?, ?, ?, ?)',
      [
        title || originalName,
        description || '',
        videoResult.url,
        thumbResult ? thumbResult.url : null,
        compressedResult ? compressedResult.url : null,
        JSON.stringify(metaData)
      ]
    );

    // 删除临时文件
    try {
      fs.unlinkSync(file.path);
      if (fs.existsSync(thumbnailPath)) fs.unlinkSync(thumbnailPath);
      if (fs.existsSync(compressedPath)) fs.unlinkSync(compressedPath);
    } catch (err) {
      console.error('删除临时文件失败:', err);
    }

    res.json({
      success: true,
      message: '视频上传成功',
      url: videoResult.url,
      thumbnail: thumbResult ? thumbResult.url : null,
      compressed: compressedResult ? compressedResult.url : null
    });
  } catch (err) {
    console.error('视频上传失败:', err);
    res.status(500).json({ error: err.message });
  }
});

// 获取视频列表接口
app.get('/api/videos', async (req, res) => {
  const { page = 1, pageSize = 12 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(pageSize);

  try {
    const [rows] = await db.query(
      'SELECT * FROM videos ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [parseInt(pageSize), offset]
    );
    res.json(rows);
  } catch (err) {
    console.error('获取视频列表失败:', err);
    res.status(500).json({ error: err.message });
  }
});

// 获取单个视频详情
app.get('/api/videos/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await db.query('SELECT * FROM videos WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: '未找到该视频' });
    }

    // 处理元数据
    let meta = {};
    if (rows[0].meta) {
      try {
        meta = typeof rows[0].meta === 'string' ? JSON.parse(rows[0].meta) : rows[0].meta;
      } catch (e) {
        meta = {};
      }
    }

    const video = {
      ...rows[0],
      meta
    };

    res.json(video);
  } catch (err) {
    console.error('获取视频详情失败:', err);
    res.status(500).json({ error: err.message });
  }
});

// 更新视频信息接口
app.put('/api/videos/:id', async (req, res) => {
  const { id } = req.params;
  const { title, description } = req.body;

  try {
    await db.query(
      'UPDATE videos SET title = ?, description = ? WHERE id = ?',
      [title, description, id]
    );

    const [updatedVideo] = await db.query('SELECT * FROM videos WHERE id = ?', [id]);

    res.json({
      success: true,
      message: '视频信息更新成功',
      video: updatedVideo[0]
    });
  } catch (err) {
    console.error('更新视频信息失败:', err);
    res.status(500).json({ error: err.message });
  }
});

// 删除视频接口
app.delete('/api/videos/:id', async (req, res) => {
  const { id } = req.params;

  try {
    // 获取视频信息
    const [videos] = await db.query(
      'SELECT url, thumbnail_url, compressed_url FROM videos WHERE id = ?',
      [id]
    );

    if (videos.length === 0) {
      return res.status(404).json({ error: '未找到该视频' });
    }

    const video = videos[0];
    const urls = [video.url, video.thumbnail_url, video.compressed_url].filter(Boolean);
    const deleteResults = [];

    // 从OSS删除所有文件
    for (const url of urls) {
      try {
        const objectName = new URL(url).pathname.substring(1);
        console.log(`尝试删除OSS对象: ${objectName}`);

        await client.delete(objectName);
        deleteResults.push({ url, success: true });
      } catch (ossErr) {
        console.error(`删除OSS对象失败: ${url}`, ossErr);
        deleteResults.push({ url, success: false, error: ossErr.message });
      }
    }

    // 从数据库删除记录
    await db.query('DELETE FROM videos WHERE id = ?', [id]);

    res.json({
      success: true,
      message: '视频删除成功',
      deletedFiles: deleteResults
    });
  } catch (err) {
    console.error('删除视频失败:', err);
    res.status(500).json({ error: err.message });
  }
});

// 上传接口
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    const { category, title, description } = req.body;
    const file = req.file;
    if (!file || !category) return res.status(400).json({ error: '缺少文件或分类' });

    // 解析EXIF参数
    let exifData = null;
    try {
      const buffer = fs.readFileSync(file.path);
      const parser = ExifParser.create(buffer);
      const result = parser.parse();
      exifData = result.tags || null;
    } catch (ex) {
      exifData = null;
    }

    // 生成多种尺寸的WebP格式图片
    const thumbPath = path.join('uploads', 'thumb_' + file.filename + '.webp');
    const largePath = path.join('uploads', 'large_' + file.filename + '.webp');

    await Promise.all([
      sharp(file.path).resize({ width: 400 }).webp({ quality: 80 }).toFile(thumbPath),
      sharp(file.path).resize({ width: 1200 }).webp({ quality: 90 }).toFile(largePath)
    ]);

    // 上传原图
    const ossPath = `${category}/${Date.now()}_${file.originalname}`;
    const result = await client.put(ossPath, file.path);

    // 上传各尺寸图片
    const thumbOssPath = `${category}/thumb_${Date.now()}_${path.parse(file.originalname).name}.webp`;
    const largeOssPath = `${category}/large_${Date.now()}_${path.parse(file.originalname).name}.webp`;

    const [thumbResult, largeResult] = await Promise.all([
      client.put(thumbOssPath, thumbPath),
      client.put(largeOssPath, largePath)
    ]);

    // 写入数据库
    await db.query(
      'INSERT INTO photos (category, url, thumb_url, large_url, title, description, exif) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [category, result.url, thumbResult.url, largeResult.url, title || '', description || '', JSON.stringify(exifData)]
    );

    // 删除本地临时文件
    fs.unlinkSync(file.path);
    fs.unlinkSync(thumbPath);
    fs.unlinkSync(largePath);

    res.json({
      url: result.url,
      thumb_url: thumbResult.url,
      large_url: largeResult.url,
      exif: exifData
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 获取图片列表接口 - 传统分页模式
app.get('/api/photos', async (req, res) => {
  const { category, page = 1, pageSize = 30 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(pageSize);

  try {
    // 构建查询条件
    let whereConditions = [];
    let queryParams = [];

    // 如果指定了分类，添加WHERE条件
    if (category && category !== 'all') {
      whereConditions.push('category = ?');
      queryParams.push(category);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // 首先查询满足条件的总记录数
    let countQuery = `SELECT COUNT(*) as total FROM photos ${whereClause}`;
    const [countResult] = await db.query(countQuery, queryParams);
    const total = countResult[0].total;

    // 查询数据 - 使用传统的OFFSET分页
    let query = `SELECT * FROM photos ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`;
    queryParams.push(parseInt(pageSize), offset);

    const [rows] = await db.query(query, queryParams);

    // 计算分页信息
    const totalPages = Math.ceil(total / parseInt(pageSize));

    // 移除延迟响应，提升用户体验和缓存效果
    // const delay = Math.random() * 300 + 100; // 100-400ms随机延迟
    // await new Promise(resolve => setTimeout(resolve, delay));

    console.log(`API响应: 分类=${category}, 页码=${page}, 返回${rows.length}张图片`);

    // 返回包含分页信息的结果
    res.json({
      items: rows,
      pagination: {
        total,
        totalPages,
        currentPage: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    });
  } catch (err) {
    console.error('获取照片列表失败:', err);
    res.status(500).json({ error: err.message });
  }
});

// 获取单张图片详情接口
app.get('/api/photos/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const [rows] = await db.query('SELECT * FROM photos WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: '未找到该图片' });
    }

    // 移除缓存控制头，使用全局中间件的设置
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 新增：获取图片特定尺寸URL的接口
app.get('/api/photos/:id/sized', async (req, res) => {
  const { id } = req.params;
  const { size = 'thumb' } = req.query; // thumb, large 或 original

  try {
    let urlField;
    switch (size) {
      case 'large':
        urlField = 'large_url';
        break;
      case 'original':
        urlField = 'url';
        break;
      case 'thumb':
      default:
        urlField = 'thumb_url';
    }

    const [rows] = await db.query(`SELECT ${urlField} FROM photos WHERE id = ?`, [id]);

    if (rows.length === 0) {
      return res.status(404).json({ error: '未找到该图片' });
    }

    // 移除缓存控制头，使用全局中间件的设置

    // 直接返回图片URL，启用浏览器缓存
    const imageUrl = rows[0][urlField];

    // 直接重定向到OSS对象
    res.redirect(imageUrl);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 新增：获取随机图片的API
app.get('/api/photos/random', async (req, res) => {
  const { category } = req.query;

  try {
    // 构建查询
    let query = 'SELECT * FROM photos';
    let params = [];

    // 如果指定了分类，添加WHERE条件
    if (category && category !== 'all') {
      query += ' WHERE category = ?';
      params.push(category);
    }

    // 添加随机排序和限制返回1条
    query += ' ORDER BY RAND() LIMIT 1';

    const [rows] = await db.query(query, params);

    if (rows.length === 0) {
      return res.status(404).json({ error: '未找到图片' });
    }

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 新增：获取多个随机图片的API
app.get('/api/photos/random/multiple', async (req, res) => {
  const { categories, limit = 6 } = req.query;
  const limitNum = parseInt(limit) || 6;

  try {
    let query = 'SELECT * FROM photos';
    let params = [];

    // 如果指定了分类，添加WHERE条件
    if (categories) {
      // 将逗号分隔的类别字符串转换为数组
      const categoryArray = categories.split(',');
      if (categoryArray.length > 0) {
        query += ' WHERE category IN (?)';
        params.push(categoryArray);
      }
    }

    // 添加随机排序和限制返回条数
    query += ' ORDER BY RAND() LIMIT ?';
    params.push(limitNum);

    const [rows] = await db.query(query, params);

    if (rows.length === 0) {
      return res.status(404).json({ error: '未找到图片' });
    }

    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 更新图片信息接口
app.put('/api/photos/:id', async (req, res) => {
  const { id } = req.params;
  const { title, description } = req.body;

  if (title === undefined && description === undefined) {
    return res.status(400).json({ error: '没有提供要更新的数据' });
  }

  try {
    // 确认图片存在
    const [existing] = await db.query('SELECT id FROM photos WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: '未找到该图片' });
    }

    // 更新图片信息
    await db.query(
      'UPDATE photos SET title = ?, description = ? WHERE id = ?',
      [title, description, id]
    );

    // 获取更新后的数据返回，确保客户端拿到最新数据
    const [updatedPhoto] = await db.query('SELECT * FROM photos WHERE id = ?', [id]);

    res.json({
      success: true,
      message: '图片信息更新成功',
      photo: updatedPhoto[0],
      timestamp: Date.now() // 添加时间戳确保响应不会被缓存
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 删除图片接口 - 同时删除数据库记录和OSS中的文件
app.delete('/api/photos/:id', async (req, res) => {
  const { id } = req.params;

  try {
    // 1. 获取图片的所有URL
    const [photos] = await db.query(
      'SELECT url, thumb_url, large_url FROM photos WHERE id = ?',
      [id]
    );

    if (photos.length === 0) {
      return res.status(404).json({ error: '未找到该图片' });
    }

    const photo = photos[0];
    const urls = [photo.url, photo.thumb_url, photo.large_url].filter(Boolean);
    const deleteResults = [];

    // 2. 从OSS删除所有文件
    for (const url of urls) {
      try {
        // 从URL中提取OSS对象名称
        const objectName = new URL(url).pathname.substring(1);
        console.log(`尝试删除OSS对象: ${objectName}`);

        // 删除对象
        await client.delete(objectName);
        deleteResults.push({ url, success: true });
      } catch (ossErr) {
        console.error(`删除OSS对象失败: ${url}`, ossErr);
        deleteResults.push({ url, success: false, error: ossErr.message });
      }
    }

    // 3. 从数据库删除记录
    await db.query('DELETE FROM photos WHERE id = ?', [id]);

    res.json({
      success: true,
      message: '图片删除成功',
      deletedFiles: deleteResults,
      timestamp: Date.now()
    });
  } catch (err) {
    console.error('删除图片失败:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// 新增: 同步OSS删除的图片，从数据库中移除已删除的图片记录
app.post('/api/sync-deleted', async (req, res) => {
  try {
    console.log('开始同步已删除的OSS对象...');

    // 1. 获取所有数据库中的图片记录
    const [photos] = await db.query('SELECT id, url, category FROM photos');

    // 存储不存在于OSS的图片ID
    const deletedIds = [];

    // 2. 逐个检查图片是否存在于OSS中
    for (const photo of photos) {
      if (!photo.url) continue;

      try {
        // 从URL中提取OSS对象名称
        const objectName = new URL(photo.url).pathname.substring(1);

        // 检查对象是否存在
        try {
          // 使用head方法检查对象是否存在，这比get方法更高效
          await client.head(objectName);
        } catch (ossErr) {
          if (ossErr.code === 'NoSuchKey' || ossErr.status === 404) {
            // 图片已从OSS中删除，添加到待删除ID列表
            deletedIds.push(photo.id);
            console.log(`图片不存在于OSS: ID=${photo.id}, URL=${photo.url}`);
          }
        }
      } catch (urlErr) {
        console.error(`无效的URL: ${photo.url}`, urlErr.message);
      }
    }

    // 3. 从数据库中删除记录
    if (deletedIds.length > 0) {
      const placeholders = deletedIds.map(() => '?').join(',');
      await db.query(`DELETE FROM photos WHERE id IN (${placeholders})`, deletedIds);

      console.log(`已从数据库删除 ${deletedIds.length} 条记录`);

      res.json({
        success: true,
        message: `已删除 ${deletedIds.length} 条不存在于OSS的记录`,
        deletedCount: deletedIds.length,
        deletedIds
      });
    } else {
      res.json({
        success: true,
        message: '没有找到需要删除的记录',
        deletedCount: 0
      });
    }
  } catch (err) {
    console.error('同步删除记录失败:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// 新增: 一站式数据同步接口 - 整合所有同步功能
app.post('/api/sync-all', async (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Transfer-Encoding', 'chunked');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const sendProgress = (data) => {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
    if (res.flush) res.flush();
  };
  try {
    sendProgress({ type: 'start', message: '开始同步OSS和数据库...' });
    // 1. 扫描数据库所有图片，建立url->记录映射
    const [dbPhotos] = await db.query('SELECT id, url, thumb_url, exif FROM photos');
    const dbMap = new Map();
    dbPhotos.forEach(photo => {
      dbMap.set(photo.url, photo);
    });
    // 2. 扫描OSS所有图片
    let continuationToken = null;
    let allOssObjects = [];
    do {
      const listResult = await client.list({ 'max-keys': 1000, marker: continuationToken });
      continuationToken = listResult.nextMarker;
      if (listResult.objects && listResult.objects.length > 0) {
        allOssObjects = allOssObjects.concat(listResult.objects);
      }
    } while (continuationToken);
    // 3. 过滤出原始图片（非缩略图/大图）
    const originalImages = allOssObjects.filter(item => {
      const name = item.name;
      const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(name);
      const isOriginal = !name.includes('thumb_') && !name.includes('large_');
      return isImage && isOriginal;
    });
    let processed = 0, added = 0, skipped = 0, failed = 0;
    const total = originalImages.length;

    // 发送初始进度
    sendProgress({
      type: 'progress',
      stage: 'start',
      processed,
      added,
      skipped,
      failed,
      total,
      message: `开始处理 ${total} 个图片...`
    });

    for (const ossImg of originalImages) {
      processed++;
      // CDN URL
      const cdnUrl = ossImg.url.replace('https://jackjiapic.oss-cn-shenzhen.aliyuncs.com', 'https://oss.jackjiapic.xyz').replace('http://jackjiapic.oss-cn-shenzhen.aliyuncs.com', 'https://oss.jackjiapic.xyz');
      // 如果数据库已存在且有缩略图和exif，跳过
      const dbRecord = dbMap.get(cdnUrl);
      if (dbRecord && dbRecord.thumb_url && dbRecord.exif && dbRecord.exif !== '{}' && dbRecord.exif !== 'null') {
        skipped++;
        sendProgress({
          type: 'progress',
          stage: 'skip',
          processed,
          added,
          skipped,
          failed,
          total,
          message: `跳过已存在且完整: ${cdnUrl}`
        });
        continue;
      }
      // 需要处理：下载原图，生成缩略图，解析exif
      try {
        const objectName = ossImg.name;
        const fileCategory = objectName.split('/')[0];
        const fileName = objectName.split('/').pop();
        const baseName = path.parse(fileName).name;
        // 下载原图
        const imageResult = await client.get(objectName);
        const imageBuffer = imageResult.content;
        // 生成缩略图
        const thumbBuffer = await sharp(imageBuffer).resize({ width: 400 }).webp({ quality: 80 }).toBuffer();
        const thumbName = objectName.replace(/([^\/]+)$/, `thumb_${baseName}.webp`);
        const thumbResult = await client.put(thumbName, thumbBuffer);
        const thumbCdnUrl = thumbResult.url.replace('https://jackjiapic.oss-cn-shenzhen.aliyuncs.com', 'https://oss.jackjiapic.xyz').replace('http://jackjiapic.oss-cn-shenzhen.aliyuncs.com', 'https://oss.jackjiapic.xyz');
        // 生成大图
        const largeBuffer = await sharp(imageBuffer).resize({ width: 1200 }).webp({ quality: 90 }).toBuffer();
        const largeName = objectName.replace(/([^\/]+)$/, `large_${baseName}.webp`);
        const largeResult = await client.put(largeName, largeBuffer);
        const largeCdnUrl = largeResult.url.replace('https://jackjiapic.oss-cn-shenzhen.aliyuncs.com', 'https://oss.jackjiapic.xyz').replace('http://jackjiapic.oss-cn-shenzhen.aliyuncs.com', 'https://oss.jackjiapic.xyz');
        // 解析EXIF
        let exifData = {};
        try {
          const parser = ExifParser.create(imageBuffer);
          const parseResult = parser.parse();
          exifData = parseResult.tags || {};
        } catch (ex) {
          exifData = {};
        }
        // 写入数据库（insert or update）
        if (dbRecord) {
          // update
          await db.query(
            'UPDATE photos SET thumb_url = ?, large_url = ?, exif = ? WHERE id = ?',
            [thumbCdnUrl, largeCdnUrl, JSON.stringify(exifData), dbRecord.id]
          );
        } else {
          // insert
          await db.query(
            'INSERT INTO photos (category, url, thumb_url, large_url, title, description, exif) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [fileCategory, cdnUrl, thumbCdnUrl, largeCdnUrl, '', '', JSON.stringify(exifData)]
          );
        }
        added++;
        sendProgress({
          type: 'progress',
          stage: 'add',
          processed,
          added,
          skipped,
          failed,
          total,
          message: `已同步: ${cdnUrl}`
        });
      } catch (err) {
        failed++;
        sendProgress({
          type: 'progress',
          stage: 'fail',
          processed,
          added,
          skipped,
          failed,
          total,
          message: `处理失败: ${ossImg.url}, err: ${err.stack || err.message}`
        });
      }
    }
    // 统计重复记录删除数量
    let duplicatesRemoved = 0;
    try {
      const [allPhotos] = await db.query('SELECT id, url FROM photos');
      const urlMap = new Map();
      const duplicateIds = [];
      for (const photo of allPhotos) {
        if (!urlMap.has(photo.url)) {
          urlMap.set(photo.url, photo.id);
        } else {
          // 已有同url，保留ID最小的
          const keepId = urlMap.get(photo.url);
          if (photo.id > keepId) {
            duplicateIds.push(photo.id);
          } else {
            duplicateIds.push(keepId);
            urlMap.set(photo.url, photo.id);
          }
        }
      }
      if (duplicateIds.length > 0) {
        const batchSize = 100;
        for (let i = 0; i < duplicateIds.length; i += batchSize) {
          const batch = duplicateIds.slice(i, i + batchSize);
          const placeholders = batch.map(() => '?').join(',');
          await db.query(`DELETE FROM photos WHERE id IN (${placeholders})`, batch);
        }
        duplicatesRemoved = duplicateIds.length;
        sendProgress({
          type: 'progress',
          stage: 'dedup',
          processed,
          added,
          skipped,
          failed,
          total,
          message: `已删除重复记录: ${duplicatesRemoved}`
        });
      }
    } catch (err) {
      sendProgress({ type: 'error', message: '去重失败: ' + (err.stack || err.message) });
    }

    // 统计删除的记录数量（检查数据库中不存在于OSS的记录）
    let deleted = 0;
    try {
      const [dbPhotos] = await db.query('SELECT id, url FROM photos');
      for (const photo of dbPhotos) {
        if (!photo.url) continue;

        try {
          // 从URL中提取OSS对象名称
          const objectName = new URL(photo.url).pathname.substring(1);

          // 检查对象是否存在
          try {
            await client.head(objectName);
          } catch (ossErr) {
            if (ossErr.code === 'NoSuchKey' || ossErr.status === 404) {
              // 图片已从OSS中删除
              deleted++;
            }
          }
        } catch (urlErr) {
          console.error(`无效的URL: ${photo.url}`, urlErr.message);
        }
      }

      // 删除不存在于OSS的记录
      if (deleted > 0) {
        const [photosToDelete] = await db.query('SELECT id, url FROM photos');
        const deletedIds = [];
        for (const photo of photosToDelete) {
          if (!photo.url) continue;

          try {
            const objectName = new URL(photo.url).pathname.substring(1);
            try {
              await client.head(objectName);
            } catch (ossErr) {
              if (ossErr.code === 'NoSuchKey' || ossErr.status === 404) {
                deletedIds.push(photo.id);
              }
            }
          } catch (urlErr) {
            console.error(`无效的URL: ${photo.url}`, urlErr.message);
          }
        }

        if (deletedIds.length > 0) {
          const placeholders = deletedIds.map(() => '?').join(',');
          await db.query(`DELETE FROM photos WHERE id IN (${placeholders})`, deletedIds);
        }
      }
    } catch (err) {
      console.error('统计删除记录失败:', err);
    }

    // 统计更新的记录数量
    let updated = 0;
    let exifUpdated = 0;
    try {
      const [updateStats] = await db.query(`
        SELECT 
          COUNT(CASE WHEN thumb_url IS NOT NULL AND thumb_url != '' THEN 1 END) as updated,
          COUNT(CASE WHEN exif IS NOT NULL AND exif != '{}' AND exif != 'null' THEN 1 END) as exifUpdated
        FROM photos 
        WHERE thumb_url IS NOT NULL AND thumb_url != ''
      `);
      updated = updateStats[0]?.updated || 0;
      exifUpdated = updateStats[0]?.exifUpdated || 0;
    } catch (err) {
      console.error('统计更新记录失败:', err);
    }

    // 发送完整的统计结果
    const stats = {
      processed,
      added,
      skipped,
      failed,
      deleted,
      updated,
      exifUpdated,
      duplicatesRemoved
    };

    sendProgress({
      type: 'complete',
      message: '同步完成',
      stats
    });
    res.end();
  } catch (err) {
    sendProgress({ type: 'error', message: err.stack || err.message });
    res.end();
  }
});

// 新增: 强制刷新缓存接口
app.post('/api/clear-cache', async (req, res) => {
  try {
    console.log('清除缓存请求...');

    // 设置强制清除缓存的响应头
    res.set('Cache-Control', 'no-cache, no-store, must-revalidate, private');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    res.set('Surrogate-Control', 'no-store');
    res.set('Clear-Site-Data', '"cache", "storage"');

    res.json({
      success: true,
      message: '缓存清除指令已发送',
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 新增: 强制刷新数据库连接
app.post('/api/refresh-db', async (req, res) => {
  try {
    console.log('刷新数据库连接...');

    // 测试数据库连接
    const [result] = await db.query('SELECT 1 as test');

    res.json({
      success: true,
      message: '数据库连接正常',
      timestamp: new Date().toISOString(),
      dbTest: result[0]
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 管理员身份验证中间件
const requireAuth = (req, res, next) => {
  if (req.session && req.session.isAdmin) {
    return next();
  } else {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized',
      message: '需要管理员权限'
    });
  }
};

// 生成验证码
app.get('/api/captcha', (req, res) => {
  console.log('请求验证码');

  const captcha = svgCaptcha.create({
    size: 4,
    noise: 2,
    color: true,
    background: '#f0f0f0'
  });

  // 将验证码保存到session
  req.session.captcha = captcha.text.toLowerCase();
  console.log('生成验证码:', captcha.text);
  console.log('保存到会话:', req.session);

  res.type('svg');
  res.status(200).send(captcha.data);
});

// 管理员登录
app.post('/api/login', async (req, res) => {
  const { username, password, captcha } = req.body;

  console.log('收到登录请求:', {
    username,
    passwordProvided: !!password,
    captchaProvided: !!captcha,
    sessionCaptcha: req.session.captcha
  });

  try {
    // 验证码检查 - 如果没有验证码，先跳过这一步（开发方便）
    if (req.session.captcha && captcha) {
      const sessionCaptcha = req.session.captcha.toLowerCase();
      const userCaptcha = captcha.toLowerCase();

      console.log('验证码比较:', { sessionCaptcha, userCaptcha });

      if (sessionCaptcha !== userCaptcha) {
        console.log('验证码不匹配');
        return res.status(400).json({ success: false, message: '验证码错误' });
      }
    }

    // 清除验证码，防止重用
    req.session.captcha = null;

    // 使用环境变量或配置获取管理员凭据
    const adminUsername = process.env.ADMIN_USERNAME || 'admin';
    const adminPassword = process.env.ADMIN_PASSWORD || '123456';

    console.log('比较凭据:', {
      providedUsername: username,
      actualUsername: adminUsername,
      passwordsMatch: password === adminPassword
    });

    if (username === adminUsername && password === adminPassword) {
      // 登录成功
      req.session.isAdmin = true;
      req.session.username = username;

      console.log('登录成功，设置会话:', req.session);

      return res.json({
        success: true,
        message: '登录成功',
        user: { username }
      });
    } else {
      console.log('用户名或密码错误');
      return res.status(401).json({
        success: false,
        message: '用户名或密码错误'
      });
    }
  } catch (err) {
    console.error('登录失败:', err);
    return res.status(500).json({
      success: false,
      message: '服务器错误'
    });
  }
});

// 检查登录状态
app.get('/api/check-auth', (req, res) => {
  if (req.session && req.session.isAdmin) {
    return res.json({
      isAuthenticated: true,
      user: { username: req.session.username }
    });
  } else {
    return res.json({
      isAuthenticated: false
    });
  }
});

// 退出登录
app.post('/api/logout', (req, res) => {
  req.session.destroy();
  return res.json({
    success: true,
    message: '已退出登录'
  });
});

// 为需要权限的API添加认证中间件
app.use('/api/photos/:id', requireAuth); // 保护照片更新和删除API
app.use('/api/upload', requireAuth); // 保护上传API
app.use('/api/sync-all', requireAuth); // 保护同步API
app.use('/api/sync-videos', requireAuth); // 保护视频同步API
app.use('/api/clear-cache', requireAuth); // 保护缓存清理API
app.use('/api/refresh-db', requireAuth); // 保护数据库刷新API

// 添加OSS URL转换为CDN URL的API
app.post('/api/convert-to-cdn', requireAuth, async (req, res) => {
  try {
    console.log('开始将OSS URL转换为CDN URL...');

    // 定义日志和结果对象
    const results = {
      photos: {
        updated: 0,
        errors: []
      },
      videos: {
        updated: 0,
        errors: []
      },
      logs: []
    };

    const addLog = (message) => {
      console.log(message);
      results.logs.push({
        time: new Date().toISOString(),
        message
      });
    };

    addLog('开始处理图片表中的URL...');

    // 获取所有照片记录
    const [photos] = await db.query('SELECT id, url, thumb_url, large_url, exif FROM photos');

    // 对每张照片进行处理
    for (const photo of photos) {
      try {
        const oldUrl = photo.url;
        const oldThumbUrl = photo.thumb_url;
        const oldLargeUrl = photo.large_url;

        if (!oldUrl) {
          addLog(`跳过ID:${photo.id}，URL为空`);
          continue;
        }

        // 转换URL格式 (从OSS直接地址转为CDN HTTPS地址)
        const newUrl = oldUrl ? oldUrl.replace('https://jackjiapic.oss-cn-shenzhen.aliyuncs.com', 'https://oss.jackjiapic.xyz').replace('http://jackjiapic.oss-cn-shenzhen.aliyuncs.com', 'https://oss.jackjiapic.xyz') : oldUrl;
        const newThumbUrl = oldThumbUrl ? oldThumbUrl.replace('https://jackjiapic.oss-cn-shenzhen.aliyuncs.com', 'https://oss.jackjiapic.xyz').replace('http://jackjiapic.oss-cn-shenzhen.aliyuncs.com', 'https://oss.jackjiapic.xyz') : oldThumbUrl;
        const newLargeUrl = oldLargeUrl ? oldLargeUrl.replace('https://jackjiapic.oss-cn-shenzhen.aliyuncs.com', 'https://oss.jackjiapic.xyz').replace('http://jackjiapic.oss-cn-shenzhen.aliyuncs.com', 'https://oss.jackjiapic.xyz') : oldLargeUrl;

        // 如果URL未发生变化，跳过
        if (oldUrl === newUrl && oldThumbUrl === newThumbUrl && oldLargeUrl === newLargeUrl) {
          addLog(`跳过ID:${photo.id}，URL已经是CDN格式`);
          continue;
        }

        // 只更新数据库中的URL字段，保留其他字段不变
        await db.query(
          'UPDATE photos SET url = ?, thumb_url = ?, large_url = ? WHERE id = ?',
          [newUrl, newThumbUrl, newLargeUrl, photo.id]
        );

        addLog(`已更新图片 ID:${photo.id} 的URL`);
        results.photos.updated++;
      } catch (err) {
        addLog(`处理图片 ID:${photo.id} 时出错: ${err.message}`);
        results.photos.errors.push({
          id: photo.id,
          error: err.message
        });
      }
    }

    addLog('开始处理视频表中的URL...');

    // 获取所有视频记录
    const [videos] = await db.query('SELECT id, url, thumbnail_url, compressed_url FROM videos');

    // 对每个视频进行处理
    for (const video of videos) {
      try {
        const oldUrl = video.url;
        const oldThumbnailUrl = video.thumbnail_url;
        const oldCompressedUrl = video.compressed_url;

        if (!oldUrl) {
          addLog(`跳过视频ID:${video.id}，URL为空`);
          continue;
        }

        // 转换URL格式为HTTPS
        const newUrl = oldUrl ? oldUrl.replace('https://jackjiapic.oss-cn-shenzhen.aliyuncs.com', 'https://oss.jackjiapic.xyz').replace('http://jackjiapic.oss-cn-shenzhen.aliyuncs.com', 'https://oss.jackjiapic.xyz') : oldUrl;
        const newThumbnailUrl = oldThumbnailUrl ? oldThumbnailUrl.replace('https://jackjiapic.oss-cn-shenzhen.aliyuncs.com', 'https://oss.jackjiapic.xyz').replace('http://jackjiapic.oss-cn-shenzhen.aliyuncs.com', 'https://oss.jackjiapic.xyz') : oldThumbnailUrl;
        const newCompressedUrl = oldCompressedUrl ? oldCompressedUrl.replace('https://jackjiapic.oss-cn-shenzhen.aliyuncs.com', 'https://oss.jackjiapic.xyz').replace('http://jackjiapic.oss-cn-shenzhen.aliyuncs.com', 'https://oss.jackjiapic.xyz') : oldCompressedUrl;

        // 如果URL未发生变化，跳过
        if (oldUrl === newUrl && oldThumbnailUrl === newThumbnailUrl && oldCompressedUrl === newCompressedUrl) {
          addLog(`跳过视频ID:${video.id}，URL已经是CDN格式`);
          continue;
        }

        // 更新数据库记录
        await db.query(
          'UPDATE videos SET url = ?, thumbnail_url = ?, compressed_url = ? WHERE id = ?',
          [newUrl, newThumbnailUrl, newCompressedUrl, video.id]
        );

        addLog(`已更新视频 ID:${video.id} 的URL`);
        results.videos.updated++;
      } catch (err) {
        addLog(`处理视频 ID:${video.id} 时出错: ${err.message}`);
        results.videos.errors.push({
          id: video.id,
          error: err.message
        });
      }
    }

    addLog('URL转换完成！');

    // 返回处理结果
    res.json({
      success: true,
      results
    });
  } catch (error) {
    console.error('URL转换失败:', error);
    res.status(500).json({
      success: false,
      message: '转换URL时发生错误',
      error: error.message
    });
  }
});

app.listen(4000, () => {
  console.log('Server running on http://localhost:4000');
}); 