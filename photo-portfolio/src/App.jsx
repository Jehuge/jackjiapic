import { Routes, Route } from 'react-router-dom'
import { useState, useEffect } from 'react'
import Header from './components/Header'
import Footer from './components/Footer'
import ScrollToTop from './components/ScrollToTop'
import Home from './pages/Home'
import Gallery from './pages/Gallery'
import PhotoDetail from './pages/PhotoDetail'
import VideoGallery from './pages/VideoGallery'
import VideoDetail from './pages/VideoDetail'
import About from './pages/About'
import NotFound from './pages/NotFound'
import Admin from './pages/Admin'
import Login from './pages/Login'

function App() {
  const [scrolled, setScrolled] = useState(false)
  // 标记是否为管理员相关页面（登录页、管理后台）
  const [isAdminPage, setIsAdminPage] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50)
    }
    
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])
  
  // 根据路径判断是否是管理页面
  useEffect(() => {
    const checkAdminPath = () => {
      const path = window.location.pathname
      setIsAdminPage(path === '/admin' || path === '/login')
    }
    
    checkAdminPath()
    
    // 监听路由变化
    window.addEventListener('popstate', checkAdminPath)
    return () => window.removeEventListener('popstate', checkAdminPath)
  }, [])

  return (
    <div className="flex flex-col min-h-screen">
      <ScrollToTop />
      {/* 管理页面不显示头部导航和页脚 */}
      {!isAdminPage && <Header scrolled={scrolled} />}
      <main className="flex-grow">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/gallery/:category" element={<Gallery />} />
          <Route path="/gallery/:category/:photoId" element={<PhotoDetail />} />
          <Route path="/photo/:photoId" element={<PhotoDetail />} />
          <Route path="/videos" element={<VideoGallery />} />
          <Route path="/video/:videoId" element={<VideoDetail />} />
          <Route path="/about" element={<About />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/login" element={<Login />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {!isAdminPage && <Footer />}
    </div>
  )
}

export default App 