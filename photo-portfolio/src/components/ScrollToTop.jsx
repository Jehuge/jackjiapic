import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

function ScrollToTop() {
  const { pathname } = useLocation()
  const prevPathnameRef = useRef(pathname)

  useEffect(() => {
    const prevPathname = prevPathnameRef.current
    const currentPathname = pathname
    
    // 判断是否需要滚动到顶部
    const shouldScrollToTop = () => {
      // 解析路径
      const prevParts = prevPathname.split('/')
      const currentParts = currentPathname.split('/')
      
      // 检查是否是图库相关页面
      const isPrevGallery = prevParts[1] === 'gallery' && prevParts[2]
      const isCurrentGallery = currentParts[1] === 'gallery' && currentParts[2]
      
      if (isPrevGallery && isCurrentGallery) {
        const prevCategory = prevParts[2]
        const currentCategory = currentParts[2]
        const prevHasPhotoId = prevParts[3] // 图片详情页有photoId
        const currentHasPhotoId = currentParts[3]
        
        // 从详情页返回图库页 - 保持滚动位置
        if (prevHasPhotoId && !currentHasPhotoId && prevCategory === currentCategory) {
          return false
        }
        
        // 从图库页进入详情页 - 滚动到顶部
        if (!prevHasPhotoId && currentHasPhotoId) {
          return true
        }
        
        // 不同分类之间切换 - 滚动到顶部
        if (prevCategory !== currentCategory) {
          return true
        }
      }
      
      // 其他页面跳转 - 滚动到顶部
      if (!isPrevGallery || !isCurrentGallery) {
        return true
      }
      
      return false
    }

    if (shouldScrollToTop()) {
      // 立即滚动到顶部，不使用平滑滚动，避免时机问题
      window.scrollTo(0, 0)
      
      // 延迟执行一次，确保图片加载完成后也在顶部
      setTimeout(() => {
        window.scrollTo(0, 0)
      }, 100)
      
      // 再次延迟执行，处理慢速网络的情况
      setTimeout(() => {
        window.scrollTo(0, 0)
      }, 500)
    }
    
    // 更新上一个路径
    prevPathnameRef.current = pathname
  }, [pathname])

  return null
}

export default ScrollToTop 