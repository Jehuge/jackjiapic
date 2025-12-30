import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { FiArrowRight, FiCamera } from 'react-icons/fi'
import { useState, useEffect } from 'react'

function Hero() {
  const [scrollY, setScrollY] = useState(0)

  useEffect(() => {
    const handleScroll = () => {
      setScrollY(window.scrollY)
    }
    
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // 背景图片数组
  const bgImages = [
    "https://images.unsplash.com/photo-1500531279542-fc8490c8ea4d?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80",
    "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1920&q=80",
    "https://images.unsplash.com/photo-1505144808419-1957a94ca61e?auto=format&fit=crop&w=1920&q=80"
  ]
  
  const [currentBg, setCurrentBg] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentBg(prev => (prev + 1) % bgImages.length)
    }, 7000)
    
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-to-b from-black to-primary">
      {/* 视差背景图片 */}
      {bgImages.map((img, index) => (
        <motion.div 
          key={index}
          className="absolute inset-0 z-0"
          initial={{ opacity: 0 }}
          animate={{ 
            opacity: currentBg === index ? 1 : 0,
            scale: currentBg === index ? 1 : 1.1
          }}
          transition={{ duration: 1.5, ease: "easeInOut" }}
        >
          <img 
            src={img}
            alt={`背景图 ${index + 1}`} 
            className="w-full h-full object-cover"
            style={{ 
              opacity: 0.6,
              transform: `translateY(${scrollY * 0.2}px)` 
            }}
          />
        </motion.div>
      ))}
      
      {/* 叠加渐变 */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/60 to-primary"></div>
      
      {/* 粒子效果装饰 */}
      <div className="absolute inset-0 z-0">
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 md:w-2 md:h-2 rounded-full bg-accent-light opacity-50"
            initial={{ 
              x: `${Math.random() * 100}vw`, 
              y: `${Math.random() * 100}vh` 
            }}
            animate={{ 
              y: [`${Math.random() * 100}vh`, `${Math.random() * 100}vh`],
              opacity: [0.2, 0.8, 0.2],
            }}
            transition={{ 
              duration: 5 + Math.random() * 10, 
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />
        ))}
      </div>
      
      {/* 圆形光晕 */}
      <div className="absolute top-1/4 -left-[300px] w-[600px] h-[600px] bg-gradient-radial from-accent/20 to-transparent rounded-full blur-3xl"></div>
      <div className="absolute bottom-0 -right-[200px] w-[500px] h-[500px] bg-gradient-radial from-accent/10 to-transparent rounded-full blur-3xl"></div>
      
      {/* 内容区域 */}
      <div className="container mx-auto px-4 z-10">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-10">
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="md:w-7/12"
          >
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: "100px" }}
              transition={{ duration: 1.2, delay: 0.3 }}
              className="h-1 bg-accent mb-6"
            ></motion.div>
            
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6">
              <motion.span 
                className="block mb-2 bg-clip-text text-transparent bg-gradient-to-r from-primary-text via-accent-light to-primary-text"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.4 }}
              >
                探索世界
              </motion.span>
              <motion.span 
                className="block"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.6 }}
              >
                定格瞬间
              </motion.span>
            </h1>
            
            <motion.p 
              className="text-lg md:text-xl text-secondary-text max-w-2xl mb-10"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.8 }}
            >
              通过镜头捕捉自然、城市、人文的独特魅力，
              记录那些稍纵即逝的美丽瞬间
            </motion.p>
            
            <motion.div 
              className="flex flex-col sm:flex-row gap-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1 }}
            >
              <Link 
                to="/gallery/cityscape" 
                className="btn bg-accent hover:bg-accent-light text-primary-text flex items-center justify-center gap-2 px-6 py-3"
              >
                浏览作品集 <FiArrowRight />
              </Link>
              <Link 
                to="/about" 
                className="btn border border-accent text-primary-text hover:bg-accent/20 transition-colors px-6 py-3"
              >
                了解更多
              </Link>
            </motion.div>
          </motion.div>
          
          {/* 装饰性相机图标 */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8, rotate: -10 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 0.8, delay: 1.2 }}
            className="hidden md:block relative"
          >
            <div className="relative">
              <motion.div 
                className="text-accent-light opacity-80"
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
              >
                <FiCamera size={120} strokeWidth={1} />
              </motion.div>
              
              <motion.div 
                className="absolute -top-6 -right-6 w-24 h-24 rounded-full border border-accent opacity-60"
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              ></motion.div>
              
              <motion.div 
                className="absolute -bottom-10 -left-10 w-16 h-16 rounded-full border border-accent-light opacity-40"
                animate={{ scale: [1, 1.3, 1] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
              ></motion.div>
            </div>
          </motion.div>
        </div>
        
        {/* 向下滚动指示器 */}
        <motion.div 
          className="absolute bottom-10 left-1/2 transform -translate-x-1/2 flex flex-col items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5, duration: 1 }}
        >
          <motion.div 
            className="w-6 h-10 border-2 border-secondary-text rounded-full flex justify-center p-1"
            animate={{ y: [0, 5, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
          >
            <motion.div 
              className="w-1 h-2 bg-secondary-text rounded-full"
              animate={{ y: [0, 5, 0] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
            ></motion.div>
          </motion.div>
          <p className="text-xs text-secondary-text mt-2">向下滚动</p>
        </motion.div>
      </div>
    </div>
  )
}

export default Hero 