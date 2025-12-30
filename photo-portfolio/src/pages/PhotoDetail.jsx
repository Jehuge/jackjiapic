import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { FiArrowLeft, FiCamera, FiClock, FiAperture, FiExternalLink, FiDownload, FiInfo, FiMaximize2, FiZoomIn, FiZoomOut, FiRotateCcw, FiMove } from 'react-icons/fi'

const API_URL = 'https://www.jackjiapic.xyz/api/photos'
//const API_URL = 'http://localhost:4000/api/photos'

function PhotoDetail() {
  const { photoId, category } = useParams()
  const navigate = useNavigate()
  const [photo, setPhoto] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isImageLoaded, setIsImageLoaded] = useState(false)
  const [showFullscreen, setShowFullscreen] = useState(false)
  const [showZoomViewer, setShowZoomViewer] = useState(false)
  const [zoomLevel, setZoomLevel] = useState(100)
  const [imagePosition, setImagePosition] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0, imageX: 0, imageY: 0 })
  const [lastMousePosition, setLastMousePosition] = useState({ x: 0, y: 0 })
  
  // 确保详情页总是从顶部开始
  useEffect(() => {
    // 立即滚动到顶部
    window.scrollTo(0, 0)
    
    // 延迟再次确保位置正确（处理图片加载导致的布局变化）
    const timeouts = [
      setTimeout(() => window.scrollTo(0, 0), 100),
      setTimeout(() => window.scrollTo(0, 0), 300),
      setTimeout(() => window.scrollTo(0, 0), 600)
    ]
    
    return () => {
      timeouts.forEach(clearTimeout)
    }
  }, [photoId])
  
  useEffect(() => {
    if (!photoId) {
      navigate('/gallery/cityscape')
      return
    }
    
    setLoading(true)
    // 添加时间戳参数以防止缓存
    const timestamp = Date.now()
    fetch(`${API_URL}/${photoId}?_t=${timestamp}`)
      .then(res => res.json())
      .then(data => {
        // 处理EXIF数据
        let exif = {}
        if (data.exif) {
          try {
            exif = typeof data.exif === 'string' ? JSON.parse(data.exif) : data.exif
          } catch (e) {
            exif = {}
          }
        }
        
        // 直接使用原始URL，启用浏览器缓存
        const addUrl = (url) => {
          return url || '';
        };
        
        // 规范化数据结构
        const photoData = {
          ...data,
          originalSrc: addUrl(data.url), // 保存原始图像URL
          src: addUrl(data.url), // 保留兼容性
          thumbnail: addUrl(data.thumb_url),
          large: addUrl(data.large_url),
          model: exif.Model || '',
          aperture: exif.FNumber ? `f/${exif.FNumber}` : '',
          shutterSpeed: exif.ExposureTime ? `${exif.ExposureTime}s` : '',
          iso: exif.ISO || exif.ISOSpeedRatings || '',
          make: exif.Make || '',
          focalLength: exif.FocalLength ? `${exif.FocalLength}mm` : '',
          exif, // 保存原始exif数据
        }
        
        setPhoto(photoData)
        setLoading(false)
      })
      .catch(err => {
        console.error('Error fetching photo details:', err)
        setLoading(false)
        // 处理错误，可能导航回上一页
      })
  }, [photoId, navigate])
  
  const handleGoBack = () => {
    // 获取之前保存的页码和分类
    const savedPage = sessionStorage.getItem('galleryCurrentPage');
    const savedCategory = sessionStorage.getItem('galleryCurrentCategory');
    
    if (category) {
      // 如果有保存的页码，则使用该页码返回
      if (savedPage && savedCategory === category) {
        navigate(`/gallery/${category}?page=${savedPage}`);
      } else {
        // 否则直接返回分类页
        navigate(`/gallery/${category}`);
      }
    } else {
      navigate(-1); // 回到上一页
    }
  }

  const handleImageLoad = () => {
    setIsImageLoaded(true)
    // 图片加载完成后，确保页面在顶部
    setTimeout(() => {
      window.scrollTo(0, 0)
    }, 50)
  }

  const handleImageClick = () => {
    setShowZoomViewer(true)
    setZoomLevel(100)
    setImagePosition({ x: 0, y: 0 })
  }

  const handleZoomIn = () => {
    setZoomLevel(prev => Math.min(prev + 25, 400))
  }

  const handleZoomOut = () => {
    setZoomLevel(prev => Math.max(prev - 25, 25))
  }

  const handleResetZoom = () => {
    setZoomLevel(100)
    setImagePosition({ x: 0, y: 0 })
  }

  const handleMouseDown = (e) => {
    if (zoomLevel > 100) {
      setIsDragging(true)
      // 记录鼠标按下时的位置和图片当前位置
      setDragStart({ 
        x: e.clientX, 
        y: e.clientY,
        imageX: imagePosition.x,
        imageY: imagePosition.y
      })
    }
  }

  const handleMouseMove = (e) => {
    if (isDragging && zoomLevel > 100) {
      // 防止过于频繁的更新
      const currentTime = Date.now()
      const timeSinceLastUpdate = currentTime - (lastMousePosition.timestamp || 0)
      
      if (timeSinceLastUpdate < 16) { // 限制为60fps
        return
      }
      
      // 计算鼠标移动的距离
      const deltaX = e.clientX - dragStart.x
      const deltaY = e.clientY - dragStart.y
      
      // 根据缩放比例调整移动距离
      const zoomFactor = zoomLevel / 100
      const adjustedDeltaX = deltaX / zoomFactor
      const adjustedDeltaY = deltaY / zoomFactor
      
      // 计算新的图片位置
      const newX = dragStart.imageX + adjustedDeltaX
      const newY = dragStart.imageY + adjustedDeltaY
      
      // 添加边界限制
      const maxOffset = Math.max(150, (zoomLevel - 100) * 2)
      const clampedX = Math.max(-maxOffset, Math.min(maxOffset, newX))
      const clampedY = Math.max(-maxOffset, Math.min(maxOffset, newY))
      
      // 更新最后鼠标位置
      setLastMousePosition({ x: e.clientX, y: e.clientY, timestamp: currentTime })
      
      // 使用 requestAnimationFrame 确保平滑更新
      requestAnimationFrame(() => {
        setImagePosition({
          x: clampedX,
          y: clampedY
        })
      })
    }
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  const handleWheel = (e) => {
    if (showZoomViewer) {
      e.preventDefault()
      const delta = e.deltaY > 0 ? -25 : 25
      setZoomLevel(prev => Math.max(25, Math.min(400, prev + delta)))
    }
  }
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary via-secondary to-primary">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="text-center"
        >
          <div className="w-16 h-16 border-4 border-accent/30 border-t-accent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-xl text-secondary-text animate-pulse">加载中...</p>
        </motion.div>
      </div>
    )
  }
  
  if (!photo) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary via-secondary to-primary">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center"
        >
          <p className="text-xl mb-4 text-primary-text">未找到此照片</p>
          <button 
            onClick={handleGoBack} 
            className="btn btn-primary inline-flex items-center hover:scale-105 transition-transform"
          >
            <FiArrowLeft className="mr-2" /> 返回
          </button>
        </motion.div>
      </div>
    )
  }

  // 始终使用优化图片
  const displayImageSrc = photo.large || photo.large_url || photo.thumbnail || photo.thumb_url
  
  return (
    <div className="min-h-screen photo-detail-container bg-gradient-to-br from-primary via-secondary to-primary relative overflow-hidden">
      {/* 炫酷背景效果 */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-accent/10 rounded-full floating-glow"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-accent-light/10 rounded-full floating-glow" style={{ animationDelay: '2s' }}></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-accent/5 rounded-full floating-glow" style={{ animationDelay: '4s' }}></div>
      </div>

      <div className="relative z-10 pt-24 pb-16">
        <div className="container mx-auto px-4">
          <AnimatePresence>
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            >
              {/* 导航区 */}
              <motion.div 
                className="mb-8"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2, duration: 0.6 }}
              >
                <button 
                  onClick={handleGoBack} 
                  className="inline-flex items-center text-secondary-text hover:text-white transition-all duration-300 hover:scale-105 group"
                >
                  <FiArrowLeft className="mr-2 group-hover:-translate-x-1 transition-transform duration-300" /> 
                  返回
                </button>
              </motion.div>
              
              {/* 照片主区域 */}
              <div className="grid grid-cols-1 xl:grid-cols-10 gap-6 lg:gap-8 items-start">
                {/* 照片区域 */}
                <motion.div 
                  className="xl:col-span-7"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.3, duration: 0.8 }}
                >
                  <div className="relative photo-container-enhanced glass-card overflow-hidden h-fit">
                    {/* 图片容器 */}
                    <div className="relative w-full flex items-center justify-center p-4 lg:p-6 image-loading-container min-h-[400px] lg:min-h-[500px]">
                      <AnimatePresence>
                        {!isImageLoaded && (
                          <motion.div
                            initial={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 flex items-center justify-center"
                          >
                            <div className="image-loading-spinner"></div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                      
                      <motion.img 
                        src={displayImageSrc} 
                        alt={photo.title || '摄影作品'} 
                        className="w-auto h-auto max-w-full max-h-[60vh] lg:max-h-[70vh] object-contain transition-all duration-500 cursor-pointer hover:scale-[1.02]"
                        style={{ objectFit: 'contain' }}
                        onLoad={handleImageLoad}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: isImageLoaded ? 1 : 0, scale: isImageLoaded ? 1 : 0.8 }}
                        transition={{ duration: 0.6 }}
                        onClick={handleImageClick}
                      />
                    </div>

                    {/* 浮动操作按钮 */}
                    <div className="absolute top-4 right-4 flex gap-2">
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setShowFullscreen(true)}
                        className="p-3 bg-black/50 backdrop-blur-sm rounded-full text-white hover:bg-accent/80 transition-all duration-300"
                      >
                        <FiMaximize2 size={20} />
                      </motion.button>
                      
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleImageClick}
                        className="p-3 bg-black/50 backdrop-blur-sm rounded-full text-white hover:bg-accent/80 transition-all duration-300"
                      >
                        <FiZoomIn size={20} />
                      </motion.button>
                    </div>

                    {/* 图片信息浮动卡片 */}
                    <motion.div 
                      className="absolute bottom-4 left-4 floating-info-enhanced"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.8, duration: 0.6 }}
                    >
                      <div className="flex items-center gap-3 lg:gap-4">
                        {photo.aperture && (
                          <div className="floating-info-item">
                            <FiAperture size={14} />
                            <span className="floating-info-text">{photo.aperture}</span>
                          </div>
                        )}
                        {photo.shutterSpeed && (
                          <div className="floating-info-item">
                            <FiClock size={14} />
                            <span className="floating-info-text">{photo.shutterSpeed}</span>
                          </div>
                        )}
                        {photo.iso && (
                          <div className="floating-info-item">
                            <span className="text-xs font-bold">ISO</span>
                            <span className="floating-info-text">{photo.iso}</span>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  </div>
                </motion.div>
                
                {/* 信息区域 */}
                <motion.div 
                  className="xl:col-span-3"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4, duration: 0.8 }}
                >
                  <div className="info-panel-enhanced">
                    {/* 标题和描述 */}
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.6, duration: 0.6 }}
                    >
                      <h1 className="text-responsive-title mb-3 text-gradient-enhanced">
                        {photo.title || '无标题'}
                      </h1>
                      {photo.description && (
                        <p className="text-secondary-text mb-6 leading-relaxed text-responsive-body">{photo.description}</p>
                      )}
                    </motion.div>
                    
                    {/* 分割线 */}
                    <motion.hr 
                      className="border-accent/20 my-6 animated-divider"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ delay: 0.8, duration: 0.6 }}
                    />
                    
                    {/* EXIF信息 */}
                    <motion.div 
                      className="spacing-optimized"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.8, duration: 0.6 }}
                    >
                      <h2 className="text-base lg:text-lg font-semibold flex items-center gap-2 mb-4">
                        <FiInfo className="text-accent" />
                        图片信息
                      </h2>
                      
                      <div className="spacing-optimized">
                        {(photo.make || photo.model) && (
                          <motion.div 
                            className="info-card-enhanced"
                            whileHover={{ x: 5 }}
                          >
                            <FiCamera className="info-card-icon" />
                            <div className="info-card-content">
                              <p className="info-card-label">相机</p>
                              <p className="info-card-value truncate">{[photo.make, photo.model].filter(Boolean).join(' ')}</p>
                            </div>
                          </motion.div>
                        )}
                        
                        {(photo.focalLength) && (
                          <motion.div 
                            className="info-card-enhanced"
                            whileHover={{ x: 5 }}
                          >
                            <FiCamera className="info-card-icon" />
                            <div className="info-card-content">
                              <p className="info-card-label">焦距</p>
                              <p className="info-card-value">{photo.focalLength}</p>
                            </div>
                          </motion.div>
                        )}
                        
                        {photo.aperture && (
                          <motion.div 
                            className="info-card-enhanced"
                            whileHover={{ x: 5 }}
                          >
                            <FiAperture className="info-card-icon" />
                            <div className="info-card-content">
                              <p className="info-card-label">光圈</p>
                              <p className="info-card-value">{photo.aperture}</p>
                            </div>
                          </motion.div>
                        )}
                        
                        {photo.shutterSpeed && (
                          <motion.div 
                            className="info-card-enhanced"
                            whileHover={{ x: 5 }}
                          >
                            <FiClock className="info-card-icon" />
                            <div className="info-card-content">
                              <p className="info-card-label">快门速度</p>
                              <p className="info-card-value">{photo.shutterSpeed}</p>
                            </div>
                          </motion.div>
                        )}
                        
                        {photo.iso && (
                          <motion.div 
                            className="info-card-enhanced"
                            whileHover={{ x: 5 }}
                          >
                            <span className="w-5 h-5 flex items-center justify-center info-card-icon font-bold text-xs lg:text-sm">ISO</span>
                            <div className="info-card-content">
                              <p className="info-card-label">感光度</p>
                              <p className="info-card-value">{photo.iso}</p>
                            </div>
                          </motion.div>
                        )}
                      </div>
                    </motion.div>
                    
                    {/* 分割线 */}
                    <motion.hr 
                      className="border-accent/20 my-6 animated-divider"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ delay: 1.0, duration: 0.6 }}
                    />
                    
                    {/* 原图下载链接 */}
                    <motion.a 
                      href={photo.originalSrc || photo.src} 
                      target="_blank"
                      rel="noopener noreferrer" 
                      download
                      className="btn btn-primary btn-enhanced-download w-full flex items-center justify-center group hover:scale-105 transition-transform"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 1.0, duration: 0.6 }}
                    >
                      <FiDownload className="mr-2 group-hover:animate-bounce" /> 
                      下载原图
                    </motion.a>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* 全屏图片模态框 */}
      <AnimatePresence>
        {showFullscreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fullscreen-modal flex items-center justify-center p-4"
            onClick={() => setShowFullscreen(false)}
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="relative max-w-full max-h-full"
              onClick={(e) => e.stopPropagation()}
            >
              <img 
                src={displayImageSrc} 
                alt={photo.title || '摄影作品'} 
                className="max-w-full max-h-full object-contain"
              />
              <button
                onClick={() => setShowFullscreen(false)}
                className="absolute top-4 right-4 p-2 bg-black/50 backdrop-blur-sm rounded-full text-white hover:bg-accent/80 transition-all duration-300"
              >
                <FiArrowLeft size={20} />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 缩放查看器 */}
      <AnimatePresence>
        {showZoomViewer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/95 backdrop-blur-sm z-50 flex items-center justify-center"
            onClick={() => setShowZoomViewer(false)}
            onWheel={handleWheel}
          >
            <div 
              className="relative w-full h-full flex items-center justify-center overflow-hidden select-none"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
            >
              <motion.img 
                src={displayImageSrc} 
                alt={photo.title || '摄影作品'} 
                className={`max-w-none object-contain ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
                style={{
                  transform: `scale(${zoomLevel / 100}) translate(${imagePosition.x}px, ${imagePosition.y}px)`,
                  transition: isDragging ? 'none' : 'transform 0.15s cubic-bezier(0.4, 0, 0.2, 1)',
                  userSelect: 'none',
                  WebkitUserSelect: 'none',
                  MozUserSelect: 'none',
                  msUserSelect: 'none',
                  willChange: isDragging ? 'transform' : 'auto',
                  backfaceVisibility: 'hidden',
                  transformStyle: 'preserve-3d'
                }}
                onClick={(e) => e.stopPropagation()}
                draggable={false}
              />
              
              {/* 缩放控制面板 */}
              <div className="absolute top-4 left-1/2 transform -translate-x-1/2 flex items-center gap-2 bg-black/70 backdrop-blur-sm rounded-lg p-2">
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleZoomOut}
                  className="p-2 bg-white/10 rounded text-white hover:bg-accent/80 transition-all duration-300"
                  disabled={zoomLevel <= 25}
                >
                  <FiZoomOut size={16} />
                </motion.button>
                
                <span className="text-white text-sm font-medium min-w-[60px] text-center">
                  {zoomLevel}%
                </span>
                
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleZoomIn}
                  className="p-2 bg-white/10 rounded text-white hover:bg-accent/80 transition-all duration-300"
                  disabled={zoomLevel >= 400}
                >
                  <FiZoomIn size={16} />
                </motion.button>
                
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleResetZoom}
                  className="p-2 bg-white/10 rounded text-white hover:bg-accent/80 transition-all duration-300"
                >
                  <FiRotateCcw size={16} />
                </motion.button>
              </div>
              
              {/* 关闭按钮 */}
              <button
                onClick={() => setShowZoomViewer(false)}
                className="absolute top-4 right-4 p-3 bg-black/50 backdrop-blur-sm rounded-full text-white hover:bg-accent/80 transition-all duration-300"
              >
                <FiArrowLeft size={20} />
              </button>
              
              {/* 拖拽提示 */}
              {zoomLevel > 100 && (
                <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black/70 backdrop-blur-sm rounded-lg p-2 text-white text-sm">
                  <FiMove size={14} className="inline mr-1" />
                  拖拽移动图片
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default PhotoDetail 