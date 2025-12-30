import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FiArrowLeft } from 'react-icons/fi'

function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-primary px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center max-w-md"
      >
        <h1 className="text-7xl font-bold mb-4">404</h1>
        <h2 className="text-2xl font-semibold mb-6">页面未找到</h2>
        <p className="text-secondary-text mb-8">
          很抱歉，您访问的页面不存在或已被移除。
        </p>
        <Link 
          to="/" 
          className="btn btn-primary inline-flex items-center"
        >
          <FiArrowLeft className="mr-2" /> 返回首页
        </Link>
      </motion.div>
    </div>
  )
}

export default NotFound 