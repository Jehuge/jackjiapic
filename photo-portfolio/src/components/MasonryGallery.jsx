import { useState, useEffect, useRef } from 'react'
import Masonry from 'react-masonry-css'
import PhotoCard from './PhotoCard'
import { motion } from 'framer-motion'

function MasonryGallery({ photos, category }) {
  const galleryRef = useRef(null)
  const [isMobile, setIsMobile] = useState(false)
  const [activeTouchItem, setActiveTouchItem] = useState(null)

  // 优化为响应式列布局
  const breakpointColumnsObj = {
    default: 3,    // 超大屏幕 4列
    1536: 3,       // 大屏幕 4列 
    1280: 3,       // 中大屏幕 4列
    1024: 3,       // 中屏幕 3列
    768: 2,        // 平板 2列
    640: 1         // 手机 1列
  }

  useEffect(() => {
    // 检测是否是移动设备
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }

    // 初始检测
    checkMobile()

    const handleResize = () => {
      checkMobile()
    }

    window.addEventListener('resize', handleResize)
    
    return () => {
      window.removeEventListener('resize', handleResize)
    }
  }, [])

  // 触摸处理函数 - 为移动端增强交互
  const handleTouchStart = (index) => {
    if (isMobile) {
      setActiveTouchItem(index)
    }
  }

  const handleTouchEnd = () => {
    if (isMobile) {
      setActiveTouchItem(null)
    }
  }

  // 图片加载状态的动画配置
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: isMobile ? 0.12 : 0.08
      }
    }
  }

  if (!photos || photos.length === 0) {
    return (
      <div className="flex flex-col justify-center items-center h-60">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="backdrop-blur-md bg-secondary/80 border border-accent/20 p-8 rounded-xl text-center shadow-xl"
        >
          <div className="inline-block mb-4 p-3 rounded-full bg-accent/20">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <p className="text-lg text-secondary-text">这个分类中暂时没有照片...</p>
        </motion.div>
      </div>
    )
  }

  return (
    <div 
      className="relative"
      ref={galleryRef}
    >
      <motion.div 
        className="mb-16"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <Masonry
          breakpointCols={breakpointColumnsObj}
          className="masonry-grid"
          columnClassName="masonry-grid-column"
        >
          {photos.map((photo, index) => {
            // 兼容后端字段并使用缩略图，避免重复添加时间戳
            const fixedPhoto = {
              ...photo,
              // 直接使用原始字段，这些字段在Gallery.jsx中已经添加了时间戳
              originalSrc: photo.originalSrc || photo.url,
              src: photo.src,
              thumbnail: photo.thumbnail,
              large: photo.large,
            }
            
            return (
              <motion.div
                key={photo.id || index}
                className={`masonry-photo-wrapper ${index % 2 === 0 ? 'photo-even' : 'photo-odd'}`}
                whileHover={!isMobile ? {
                  y: -8,
                  scale: 1.02,
                  transition: { duration: 0.4, ease: "easeOut" }
                } : {}}
                onTouchStart={() => handleTouchStart(index)}
                onTouchEnd={handleTouchEnd}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ 
                  duration: 0.5, 
                  delay: index * 0.1,
                  ease: "easeOut"
                }}
              >
                <PhotoCard 
                  photo={fixedPhoto} 
                  index={index}
                  category={category}
                  isMobile={isMobile}
                  isActive={activeTouchItem === index}
                />
              </motion.div>
            )
          })}
        </Masonry>
      </motion.div>
    </div>
  )
}

export default MasonryGallery 