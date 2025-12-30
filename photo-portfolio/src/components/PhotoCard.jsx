import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import ProgressiveImage from 'react-progressive-graceful-image'
import { FiCamera, FiClock, FiAperture, FiZap, FiZoomIn} from 'react-icons/fi'

function PhotoCard({ photo, index, category, isMobile = false, isActive = false }) {
  const [exifData, setExifData] = useState(null)
  const [hover, setHover] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    // 优先用真实 exif 数据
    if (photo.exif && typeof photo.exif === 'object') {
      // 格式化拍摄时间
      let shootTime = '';
      if (photo.exif.DateTimeOriginal) {
        shootTime = formatDate(photo.exif.DateTimeOriginal);
      } else if (photo.exif.CreateDate) {
        shootTime = formatDate(photo.exif.CreateDate);
      }

      setExifData({
        make: photo.make || photo.exif.Make || '',
        model: photo.model || photo.exif.Model || '',
        focalLength: photo.focalLength || photo.exif.FocalLength || '',
        aperture: photo.aperture || (photo.exif.FNumber ? `f/${photo.exif.FNumber}` : ''),
        shutterSpeed: photo.shutterSpeed || photo.exif.ExposureTime || '',
        iso: photo.iso || photo.exif.ISO || photo.exif.ISOSpeedRatings || '',
        shootTime: shootTime
      });
    } else {
      // fallback
      setExifData({
        make: photo.make || '',
        model: photo.model || '',
        focalLength: photo.focalLength || '',
        aperture: photo.aperture || '',
        shutterSpeed: photo.shutterSpeed || '',
        iso: photo.iso || '',
        shootTime: ''
      });
    }
  }, [photo])

const formatDate = (timestamp) => {
  if (typeof timestamp === 'number') {
    let date;
    if (timestamp.toString().length === 10) {
      date = new Date(timestamp * 1000);
    } else {
      date = new Date(timestamp);
    }
    
    // 核心：将UTC时间转换为北京时间
    // 计算：UTC时间 + 8小时 - 本地时区偏移
    const beijingTime = new Date(date.getTime() - (8 * 60 * 60 * 1000));
    
    return beijingTime.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  }
  return timestamp;
}
  // 在照片墙中使用同一个缩略图引用，避免重复请求
  const thumbSource = photo.thumbnail || photo.thumb_url || photo.src
  
  // 占位图和主图使用完全相同的引用，避免重复请求
  const placeholderSrc = thumbSource
  const mainImageSrc = thumbSource
  
  // 处理点击事件，跳转到详情页
  const handleClick = () => {
    // 获取URL中的页码参数（如果有）
    const urlParams = new URLSearchParams(window.location.search);
    const currentPage = urlParams.get('page') || '1';
    
    // 保存当前页码、分类和滚动位置到sessionStorage，以便返回时恢复
    if (category) {
      sessionStorage.setItem('galleryCurrentPage', currentPage);
      sessionStorage.setItem('galleryCurrentCategory', category);
      sessionStorage.setItem('galleryScrollPosition', window.scrollY);
      navigate(`/gallery/${category}/${photo.id}`);
    } else {
      navigate(`/photo/${photo.id}`);
    }
  }

  // 使用移动设备特定效果或桌面效果
  const showInfo = hover || (isMobile && isActive);

  return (
    <motion.div 
      className={`masonry-item overflow-hidden rounded-xl shadow-lg transition-all duration-300 border border-accent/10 ${isMobile ? 'mobile-card' : ''}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.05 }}
      whileHover={!isMobile ? { 
        y: -4,
        scale: 1.02,
        boxShadow: "0 12px 35px rgba(166, 124, 82, 0.15), 0 0 0 1px rgba(166, 124, 82, 0.1)" 
      } : {}}
      onMouseEnter={() => !isMobile && setHover(true)}
      onMouseLeave={() => !isMobile && setHover(false)}
      onClick={handleClick}
    >
      {/* 移动端指示条 */}
      {isMobile && (
        <motion.div 
          className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-accent to-transparent z-20"
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: isActive ? 1 : 0, opacity: isActive ? 1 : 0 }}
          transition={{ duration: 0.3 }}
        />
      )}
      
      <div className="relative cursor-pointer overflow-hidden">
        <div className="preserve-aspect-ratio">
          <ProgressiveImage 
            src={mainImageSrc} 
            placeholder={placeholderSrc}
          >
            {(src, loading) => (
              <motion.img 
                src={src} 
                alt={photo.title || '摄影作品'} 
                className={`w-full natural-img ${loading ? 'image-loading' : 'image-loaded'}`}
                initial={false}
                animate={{ 
                  filter: showInfo ? 'brightness(1.1)' : 'brightness(1)'
                }}
                transition={{ duration: 0.3, ease: "easeOut" }}
              />
            )}
          </ProgressiveImage>
          
          {/* 简单的悬停遮罩 */}
          <motion.div 
            className="absolute inset-0 bg-black/0"
            animate={{ backgroundColor: showInfo ? 'rgba(0,0,0,0.15)' : 'rgba(0,0,0,0)' }}
            transition={{ duration: 0.3 }}
          />
        </div>
        
        {/* 悬停信息覆盖层 */}
        <motion.div 
          className="absolute inset-0 flex flex-col justify-end"
          initial={{ opacity: 0 }}
          animate={{ opacity: showInfo ? 1 : 0 }}
          transition={{ duration: 0.3 }}
        >
          {/* 渐变遮罩 */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent" />
          
          {/* 内容容器 */}
          <motion.div 
            className="relative z-10 p-4"
            initial={{ y: 20 }}
            animate={{ y: showInfo ? 0 : 20 }}
            transition={{ duration: 0.3 }}
          >
            <h3 className="text-lg font-medium text-white">
              {photo.title || '无标题'}
            </h3>
            
            {photo.description && (
              <p className="text-sm text-gray-300 mt-1 line-clamp-2">{photo.description}</p>
            )}
            
            {/* exif参数展示优化 - 在移动设备上只显示部分信息 */}
            {exifData && (exifData.focalLength || exifData.aperture || exifData.shutterSpeed || exifData.iso) && (
              <motion.div 
                className={`mt-3 grid ${isMobile ? 'grid-cols-1' : 'grid-cols-2'} gap-2 text-xs text-gray-300 backdrop-blur-md bg-black/60 border border-accent/20 p-3 rounded-lg`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: showInfo ? 1 : 0, y: showInfo ? 0 : 10 }}
                transition={{ duration: 0.3, delay: 0.1 }}
              >
                {/* 移动设备上优先显示相机型号 */}
                {isMobile ? (
                  <> 
                    {exifData.focalLength && (
                      <div className="flex items-center">
                        <FiZoomIn className="mr-1 text-accent-light" />
                        <span className="truncate">{exifData.focalLength}mm</span>
                      </div>
                    )}
                    
                    {exifData.shootTime && (
                      <div className="flex items-center">
                        <FiClock className="mr-1 text-accent-light" />
                        <span>{exifData.shootTime}</span>
                      </div>
                    )}
                  </>
                ) : (
                  <> 
                    {exifData.focalLength && (
                      <div className="flex items-center">
                        <FiZoomIn className="mr-1 text-accent-light" />
                        <span className="truncate">{exifData.focalLength}mm</span>
                      </div>
                    )}
                  </>
                )}
                
                {/* 在非移动设备上，显示更多信息 */}
                {!isMobile && (
                  <> 
                    {exifData.shootTime && (
                      <div className="flex items-center">
                        <FiClock className="mr-1 text-accent-light" />
                        <span>{exifData.shootTime}</span>
                      </div>
                    )}
                  
                  {exifData.aperture && (
                    <div className="flex items-center">
                      <FiAperture className="mr-1 text-accent-light" />
                      <span>{exifData.aperture}</span>
                    </div>
                  )}
                    {exifData.shutterSpeed && (
                      <div className="flex items-center">
                        <FiClock className="mr-1 text-accent-light" />
                        <span>{exifData.shutterSpeed}s</span>
                      </div>
                    )}
                    {exifData.iso && (
                      <div className="flex items-center">
                        <FiZap className="mr-1 text-accent-light" />
                        <span>ISO {exifData.iso}</span>
                      </div>
                    )}
                  </>
                )}
              </motion.div>
            )}
          </motion.div>
        </motion.div>
        
        {/* 移动设备触摸反馈 */}
        {isMobile && (
          <motion.div 
            className="absolute inset-0 bg-gradient-to-t from-accent/30 to-transparent opacity-0"
            animate={{ opacity: isActive ? 0.3 : 0 }}
            transition={{ duration: 0.2 }}
          />
        )}
      </div>
    </motion.div>
  )
}

export default PhotoCard