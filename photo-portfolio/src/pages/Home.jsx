import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import Hero from '../components/Hero'
import { FiArrowRight, FiChevronRight } from 'react-icons/fi'

function Home() {
  const [categories, setCategories] = useState([
    { 
      id: 'cityscape', 
      name: '城市风光', 
      description: '探索城市的建筑与灯光',
      image: 'https://oss.jackjiapic.xyz/cityscape/thumb_7-23-4.webp'
    },
    { 
      id: 'people', 
      name: '人物', 
      description: '捕捉人们的情感与故事',
      image: 'https://oss.jackjiapic.xyz/people/thumb_7-23-3.webp'
    },
    { 
      id: 'animals', 
      name: '动物', 
      description: '记录动物的自然生态',
      image: 'https://oss.jackjiapic.xyz/animals/thumb_kapibala.webp'
    },
    { 
      id: 'nature', 
      name: '自然风光', 
      description: '展现大自然的壮丽美景',
      image: 'https://oss.jackjiapic.xyz/nature/thumb_838.webp'
    },
    { 
      id: 'video', 
      name: '视频', 
      description: '动态影像作品集',
      image: 'https://oss.jackjiapic.xyz/video/thumb_1753671403641_7-28oss.jpg'
    },
    {
      id: 'snap',
      name: '随手拍',
      description: '记录生活中的点滴瞬间',
      image: 'https://oss.jackjiapic.xyz/snap/thumb_20250626-DSC_1634-DxO_DeepPRIME%20XD2s_XD.webp'
    }
  ])
  const [loading, setLoading] = useState(false)
  
  // 不再需要从API获取随机图片
  useEffect(() => {
    // 直接将loading设置为false，因为使用的是静态图片
    setLoading(false)
  }, [])
  
  return (
    <div>
      {/* 英雄区 */}
      <Hero />
      
      {/* 分类区域 */}
      <section className="py-20 bg-secondary relative overflow-hidden">
        {/* 背景装饰 */}
        <motion.div 
          className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-accent-light/30 to-transparent"
          animate={{ x: ['-100%', '100%'] }}
          transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
        ></motion.div>
        
        <motion.div 
          className="absolute bottom-0 right-0 w-72 h-72 rounded-full bg-gradient-radial from-accent/10 to-transparent blur-3xl"
          animate={{ opacity: [0.05, 0.1, 0.05] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        ></motion.div>
        
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true, margin: "-100px" }}
            className="text-center mb-12 relative"
          >
            <div className="h-0.5 w-12 bg-accent mx-auto mb-4"></div>
            <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-4">探索分类</h2>
            <p className="text-secondary-text max-w-2xl mx-auto">
              浏览不同主题的摄影作品，找到属于你的视觉灵感
            </p>
          </motion.div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {loading ? (
              // 加载状态显示骨架屏
              Array(6).fill(0).map((_, index) => (
                <motion.div
                  key={`skeleton-${index}`}
                  initial={{ opacity: 0.5 }}
                  animate={{ opacity: [0.5, 0.8, 0.5] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  className="rounded-lg overflow-hidden shadow-lg shadow-black/20 h-72 bg-primary/50"
                >
                  <div className="h-full w-full flex items-center justify-center">
                    <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin"></div>
                  </div>
                </motion.div>
              ))
            ) : (
              // 显示分类卡片
              categories.map((category, index) => (
                <motion.div
                  key={category.id}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  viewport={{ once: true, margin: "-50px" }}
                  whileHover={{ y: -8 }}
                  className="group"
                >
                  <Link 
                    to={category.id === 'video' ? '/videos' : `/gallery/${category.id}`}
                    className="block relative rounded-lg overflow-hidden shadow-lg shadow-black/20 h-72 transition-all duration-500"
                  >
                    <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-all duration-500 z-10"></div>
                    <motion.img 
                      src={category.image} 
                      alt={category.name}
                      className="w-full h-full object-cover transition-all duration-700"
                      whileHover={{ scale: 1.05 }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent flex flex-col justify-end p-6 z-20">
                      <div className="transform transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                        <div className="flex items-center mb-2">
                          <div className="w-8 h-0.5 bg-accent-light mr-3"></div>
                          <h3 className="text-xl font-bold">{category.name}</h3>
                        </div>
                        <p className="text-secondary-text mb-4">{category.description}</p>
                        <div className="flex items-center text-accent-light text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                          <span>查看分类</span>
                          <FiChevronRight className="ml-1 group-hover:translate-x-1 transition-transform" />
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))
            )}
          </div>
          
          {/* 装饰性点缀 */}
          <div className="relative h-16 mt-10">
            <motion.div 
              className="absolute left-1/4 top-1/2 w-2 h-2 rounded-full bg-accent-light"
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
            ></motion.div>
            <motion.div 
              className="absolute left-1/2 top-1/3 w-3 h-3 rounded-full bg-accent opacity-30"
              animate={{ y: [0, -15, 0] }}
              transition={{ duration: 3, repeat: Infinity, delay: 0.5 }}
            ></motion.div>
            <motion.div 
              className="absolute left-3/4 top-1/2 w-2 h-2 rounded-full bg-accent-light opacity-60"
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 2.5, repeat: Infinity, delay: 1 }}
            ></motion.div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Home