import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiArrowLeft, FiFileText, FiClock, FiExternalLink, FiDownload } from 'react-icons/fi';

const API_URL = 'https://www.jackjiapic.xyz/api/videos';
//const API_URL = 'http://localhost:4000/api/videos';

function VideoDetail() {
  const { videoId } = useParams();
  const navigate = useNavigate();
  const [video, setVideo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [playingOriginal, setPlayingOriginal] = useState(false);
  
  useEffect(() => {
    if (!videoId) {
      navigate('/videos');
      return;
    }
    
    setLoading(true);
    // 添加时间戳参数以防止缓存
    const timestamp = Date.now();
    fetch(`${API_URL}/${videoId}?_t=${timestamp}`)
      .then(res => res.json())
      .then(data => {
        // 规范化数据结构和元数据
        let meta = {};
        if (data.meta) {
          try {
            meta = typeof data.meta === 'string' ? JSON.parse(data.meta) : data.meta;
          } catch (e) {
            meta = {};
          }
        }
        
        // 准备视频信息
        const videoData = {
          ...data,
          meta,
          // 提取视频时长
          duration: meta.format?.duration ? formatDuration(meta.format.duration) : '未知',
          // 提取视频分辨率
          resolution: extractResolution(meta),
          // 提取视频格式
          format: meta.format?.format_name || '未知',
          // 默认使用压缩版本，如果没有则使用原始视频
          defaultSource: data.compressed_url || data.url
        };
        
        setVideo(videoData);
        setLoading(false);
        // 默认不播放原始视频
        setPlayingOriginal(false);
      })
      .catch(err => {
        console.error('获取视频详情出错:', err);
        setLoading(false);
      });
  }, [videoId, navigate]);
  
  // 处理返回按钮
  const handleGoBack = () => {
    navigate('/videos');
  };
  
  // 切换播放原始视频或压缩视频
  const toggleVideoVersion = () => {
    setPlayingOriginal(!playingOriginal);
  };
  
  // 格式化时长
  const formatDuration = (seconds) => {
    if (!seconds) return '未知';
    
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };
  
  // 提取分辨率
  const extractResolution = (meta) => {
    if (!meta || !meta.streams) return '未知';
    
    const videoStream = meta.streams.find(s => s.codec_type === 'video');
    if (videoStream && videoStream.width && videoStream.height) {
      return `${videoStream.width}x${videoStream.height}`;
    }
    return '未知';
  };
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-xl text-secondary-text">加载中...</p>
      </div>
    );
  }
  
  if (!video) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-xl mb-4">未找到此视频</p>
          <button 
            onClick={handleGoBack} 
            className="btn btn-primary inline-flex items-center"
          >
            <FiArrowLeft className="mr-2" /> 返回
          </button>
        </div>
      </div>
    );
  }

  // 确定要播放的视频源
  const videoSrc = playingOriginal ? video.url : (video.compressed_url || video.url);
  
  // 检查是否有压缩版本
  const hasCompressedVersion = !!video.compressed_url;
  
  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          {/* 导航区 */}
          <div className="mb-8">
            <button 
              onClick={handleGoBack} 
              className="inline-flex items-center text-secondary-text hover:text-white"
            >
              <FiArrowLeft className="mr-2" /> 返回视频库
            </button>
          </div>
          
          {/* 视频主区域 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* 视频播放区域 */}
            <div className="lg:col-span-8 bg-secondary rounded-lg overflow-hidden">
              <div className="aspect-video relative">
                <video
                  src={videoSrc}
                  className="w-full h-full object-contain bg-black"
                  controls
                  controlsList="nodownload"
                  poster={video.thumbnail_url}
                  preload="metadata"
                />
              </div>
              
              {/* 视频质量控制 */}
              {hasCompressedVersion && (
                <div className="px-4 py-3 bg-secondary-dark flex items-center justify-between">
                  <div>
                    <span className="text-sm text-secondary-text">当前播放: </span>
                    <span className="font-semibold">
                      {playingOriginal ? '原始视频 (高资源消耗)' : '优化版本 (节省资源)'}
                    </span>
                  </div>
                  <button 
                    onClick={toggleVideoVersion}
                    className={`btn btn-sm ${playingOriginal ? 'btn-accent' : 'btn-outline-accent'}`}
                  >
                    切换到{playingOriginal ? '优化版本' : '原始视频'}
                  </button>
                </div>
              )}
            </div>
            
            {/* 信息区域 */}
            <div className="lg:col-span-4">
              <div className="bg-secondary rounded-lg p-6">
                {/* 标题和描述 */}
                <h1 className="text-2xl font-bold mb-2">{video.title || '无标题视频'}</h1>
                {video.description && (
                  <p className="text-secondary-text mb-6">{video.description}</p>
                )}
                
                {/* 分割线 */}
                <hr className="border-accent/20 my-6" />
                
                {/* 视频信息 */}
                <div className="space-y-4">
                  <h2 className="text-lg font-semibold">视频信息</h2>
                  
                  <div className="flex items-center">
                    <FiClock className="mr-3 text-accent" />
                    <div>
                      <p className="text-sm text-secondary-text">时长</p>
                      <p>{video.duration}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center">
                    <FiFileText className="mr-3 text-accent" />
                    <div>
                      <p className="text-sm text-secondary-text">格式</p>
                      <p>{video.format}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center">
                    <FiFileText className="mr-3 text-accent" />
                    <div>
                      <p className="text-sm text-secondary-text">分辨率</p>
                      <p>{video.resolution}</p>
                    </div>
                  </div>
                </div>
                
                {/* 分割线 */}
                <hr className="border-accent/20 my-6" />
                
                {/* 下载链接 */}
                <div className="space-y-3">
                  {video.compressed_url && (
                    <a 
                      href={video.compressed_url} 
                      target="_blank"
                      rel="noopener noreferrer" 
                      download
                      className="btn btn-secondary w-full flex items-center justify-center"
                    >
                      <FiDownload className="mr-2" /> 下载优化版本
                    </a>
                  )}
                  
                  <a 
                    href={video.url} 
                    target="_blank"
                    rel="noopener noreferrer" 
                    download
                    className="btn btn-primary w-full flex items-center justify-center"
                  >
                    <FiExternalLink className="mr-2" /> 下载原始视频
                  </a>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default VideoDetail; 