import { motion, useScroll, useTransform } from 'framer-motion'
import { FiCamera, FiMail, FiMapPin, FiAward, FiEye } from 'react-icons/fi'
import { useEffect, useRef } from 'react'

function About() {
  const containerRef = useRef(null)
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"]
  })

  const y = useTransform(scrollYProgress, [0, 1], ["0%", "50%"])
  const opacity = useTransform(scrollYProgress, [0, 0.5], [1, 0])

  return (
    <div ref={containerRef} className="relative min-h-screen bg-primary overflow-hidden">
      {/* 动态背景渐变 */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary via-secondary to-primary">
        <div className="absolute inset-0 bg-gradient-radial from-accent/10 via-transparent to-transparent"></div>
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-accent/5 to-transparent"></div>
      </div>

      {/* 浮动粒子效果 */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-accent/30 rounded-full"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            animate={{
              y: [0, -100, 0],
              opacity: [0, 1, 0],
            }}
            transition={{
              duration: 3 + Math.random() * 2,
              repeat: Infinity,
              delay: Math.random() * 2,
            }}
          />
        ))}
      </div>

      <div className="relative pt-24 pb-16">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="max-w-6xl mx-auto"
          >
            {/* 标题区域 */}
            <motion.div 
              className="text-center mb-16"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <h1 className="text-4xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-primary-text via-accent to-primary-text bg-clip-text text-transparent">
                关于菜鸟摄影师
              </h1>
              <div className="relative">
                <div className="h-1 w-32 bg-gradient-to-r from-accent to-accent-light mx-auto rounded-full"></div>
                <motion.div 
                  className="absolute top-0 left-1/2 transform -translate-x-1/2 h-1 bg-accent rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: "8rem" }}
                  transition={{ duration: 1, delay: 0.5 }}
                ></motion.div>
              </div>
            </motion.div>

            {/* 主要内容区域 */}
            <div className="relative">
              {/* 连接线效果 */}
              <div className="hidden lg:block absolute top-1/2 left-0 right-0 h-px bg-gradient-to-r from-transparent via-accent/30 to-transparent transform -translate-y-1/2 z-0"></div>
              
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-12 mb-20 relative z-10">
                {/* 照片区域 - 增加比例 */}
                <motion.div 
                  className="lg:col-span-2"
                  initial={{ opacity: 0, x: -50 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.8, delay: 0.3 }}
                >
                  <div className="relative group">
                    <div className="absolute inset-0 bg-gradient-to-r from-accent to-accent-light rounded-2xl blur-xl opacity-30 group-hover:opacity-50 transition-opacity duration-500"></div>
                    <div className="relative rounded-2xl overflow-hidden backdrop-blur-sm bg-secondary/20 border border-accent/20">
                      <motion.img
                        src="https://oss.jackjiapic.xyz/other/large_TJQ_0381.webp"
                        alt="摄影师照片"
                        className="w-full h-[500px] object-cover"
                        whileHover={{ scale: 1.05 }}
                        transition={{ duration: 0.3 }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
                      {/* 添加摄影师标签 */}
                      
                      {/* 添加装饰性元素 */}
                      <div className="absolute top-4 right-4">
                        <div className="w-3 h-3 bg-accent rounded-full animate-pulse"></div>
                      </div>
                    </div>
                  </div>
                </motion.div>

                {/* 信息区域 - 调整比例 */}
                <motion.div 
                  className="lg:col-span-3"
                  initial={{ opacity: 0, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.8, delay: 0.4 }}
                >
                  <div className="backdrop-blur-sm bg-secondary/20 rounded-2xl p-8 border border-accent/20 h-full flex flex-col justify-center relative">
                    {/* 装饰性边框 */}
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-accent to-accent-light rounded-t-2xl"></div>
                    
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.6, delay: 0.6 }}
                      className="mb-6"
                    >
                      <h2 className="text-4xl font-bold mb-4 bg-gradient-to-r from-accent to-accent-light bg-clip-text text-transparent">
                        TianJQ
                      </h2>
                      <div className="h-1 w-20 bg-gradient-to-r from-accent to-accent-light rounded-full"></div>
                    </motion.div>
                    
                    <motion.p 
                      className="text-secondary-text mb-8 text-lg leading-relaxed"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.6, delay: 0.7 }}
                    >
                      自2025年开始摄影创作，专注于风光、人文和城市摄影。作品在小红书等多平台发布。
                      热爱用镜头记录世界各地的自然风光和城市风貌，希望通过照片传递美的感受和独特视角。
                    </motion.p>

                    <motion.div 
                      className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.6, delay: 0.8 }}
                    >
                      <motion.div 
                        className="flex items-center text-secondary-text group"
                        whileHover={{ scale: 1.05 }}
                        transition={{ duration: 0.2 }}
                      >
                        <div className="p-3 bg-accent/10 rounded-lg mr-4 group-hover:bg-accent/20 transition-colors">
                          <FiCamera className="text-accent text-xl" />
                        </div>
                        <span className="text-lg">尼康</span>
                      </motion.div>
                      
                      <motion.div 
                        className="flex items-center text-secondary-text group"
                        whileHover={{ scale: 1.05 }}
                        transition={{ duration: 0.2 }}
                      >
                        <div className="p-3 bg-accent/10 rounded-lg mr-4 group-hover:bg-accent/20 transition-colors">
                          <FiMapPin className="text-accent text-xl" />
                        </div>
                        <span className="text-lg">长沙, 中国</span>
                      </motion.div>
                    </motion.div>

                    <motion.div 
                      className="flex items-center text-secondary-text group"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.6, delay: 0.9 }}
                      whileHover={{ scale: 1.05 }}
                    >
                      <div className="p-3 bg-accent/10 rounded-lg mr-4 group-hover:bg-accent/20 transition-colors">
                        <FiMail className="text-accent text-xl" />
                      </div>
                      <span className="text-lg">jackjia798@163.com</span>
                    </motion.div>
                  </div>
                </motion.div>
              </div>
            </div>

            {/* 摄影理念区域 */}
            <motion.div 
              className="mb-20"
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              viewport={{ once: true }}
            >
              <h2 className="text-3xl font-bold mb-8 text-center bg-gradient-to-r from-accent to-accent-light bg-clip-text text-transparent">
                摄影理念
              </h2>
              
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-accent/20 to-accent-light/20 rounded-3xl blur-3xl"></div>
                <div className="relative backdrop-blur-sm bg-secondary/30 rounded-3xl p-10 border border-accent/20">
                                     <motion.div
                     initial={{ opacity: 0, scale: 0.9 }}
                     whileInView={{ opacity: 1, scale: 1 }}
                     transition={{ duration: 0.6 }}
                     viewport={{ once: true }}
                     className="text-center mb-8"
                   >
                     <div className="w-16 h-1 bg-gradient-to-r from-accent to-accent-light mx-auto mb-6 rounded-full"></div>
                     <p className="text-2xl italic text-accent font-medium leading-relaxed">
                       "摄影不仅是记录，更是表达。我追求的不是完美的技术，而是能够打动人心的瞬间。"
                     </p>
                   </motion.div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <motion.p 
                      className="text-secondary-text text-lg leading-relaxed"
                      initial={{ opacity: 0, x: -20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.6, delay: 0.2 }}
                      viewport={{ once: true }}
                    >
                      我的摄影作品大多关注光影的变化和瞬间的情感表达。无论是壮丽的自然风光，繁华的城市景象，还是日常生活中的人文故事，
                      我都希望通过镜头捕捉那些容易被忽略却又充满魅力的细节。
                    </motion.p>

                    <motion.p 
                      className="text-secondary-text text-lg leading-relaxed"
                      initial={{ opacity: 0, x: 20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.6, delay: 0.4 }}
                      viewport={{ once: true }}
                    >
                      每一张照片背后，都有一个值得讲述的故事。我希望通过这个作品集，与观众分享我所看到的世界，以及我对这个世界的理解和感受。
                    </motion.p>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* 获奖经历区域 */}
            {/* <motion.div
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              viewport={{ once: true }}
            >
              <h2 className="text-3xl font-bold mb-8 text-center bg-gradient-to-r from-accent to-accent-light bg-clip-text text-transparent">
                获奖经历
              </h2>
              
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-accent/10 to-accent-light/10 rounded-3xl blur-2xl"></div>
                <motion.div
                  className="relative backdrop-blur-sm bg-secondary/30 p-8 rounded-3xl border border-accent/20 text-center"
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.6 }}
                  viewport={{ once: true }}
                >
                  <FiAward className="text-accent text-5xl mx-auto mb-6" />
                  <h3 className="text-2xl font-semibold mb-4 text-primary-text">暂无获奖经历</h3>
                  <p className="text-secondary-text text-lg">
                    目前正在努力创作中，期待未来能够获得更多认可和奖项。
                  </p>
                </motion.div>
              </div>
            </motion.div> */}
          </motion.div>
        </div>
      </div>
    </div>
  )
}

export default About 