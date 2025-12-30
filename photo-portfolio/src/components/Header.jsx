import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FiMenu, FiX, FiCamera, FiVideo } from 'react-icons/fi'
import { AnimatePresence } from 'framer-motion'

const categories = [
  { name: '城市风光', path: '/gallery/cityscape' },
  { name: '人物', path: '/gallery/people' },
  { name: '动物', path: '/gallery/animals' },
  { name: '自然风光', path: '/gallery/nature' },
  { name: '抽象艺术', path: '/gallery/snap' },
]

function Header({ scrolled }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen)
  }

  return (
    <header className={`fixed w-full z-50 transition-all duration-500 ${
      scrolled 
        ? 'backdrop-blur-md bg-primary/80 border-b border-accent/20 shadow-lg py-2' 
        : 'backdrop-blur-sm bg-transparent py-4'
    }`}>
      <div className="container mx-auto flex justify-between items-center">
        <Link to="/" className="flex items-center space-x-2 group">
          <motion.div
            whileHover={{ scale: 1.1, rotate: 5 }}
            transition={{ duration: 0.3 }}
            className="relative"
          >
            <FiCamera className="text-2xl text-accent" />
            <div className="absolute inset-0 bg-accent/20 rounded-full blur-sm group-hover:bg-accent/30 transition-all duration-300"></div>
          </motion.div>
          <span className="text-xl font-bold bg-gradient-to-r from-primary-text via-accent to-primary-text bg-clip-text text-transparent">
            TianJQ摄影作品集
          </span>
        </Link>

        {/* 桌面导航 */}
        <nav className="hidden md:flex space-x-6">
          {categories.map((category) => (
            <NavLink
              key={category.path}
              to={category.path}
              className={({ isActive }) => 
                `relative px-3 py-2 rounded-md transition-all duration-300 hover:bg-accent/20 hover:text-white ${
                  isActive 
                    ? 'text-white bg-accent/30 shadow-lg' 
                    : 'text-secondary-text hover:shadow-md'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {category.name}
                  {isActive && (
                    <motion.div
                      layoutId="activeTab"
                      className="absolute inset-0 bg-accent/20 rounded-md -z-10"
                      initial={false}
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
          <NavLink
            to="/videos"
            className={({ isActive }) => 
              `relative px-3 py-2 rounded-md transition-all duration-300 hover:bg-accent/20 hover:text-white flex items-center ${
                isActive 
                  ? 'text-white bg-accent/30 shadow-lg' 
                  : 'text-secondary-text hover:shadow-md'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <FiVideo className="mr-1" />
                视频库
                {isActive && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute inset-0 bg-accent/20 rounded-md -z-10"
                    initial={false}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  />
                )}
              </>
            )}
          </NavLink>
          <NavLink
            to="/about"
            className={({ isActive }) => 
              `relative px-3 py-2 rounded-md transition-all duration-300 hover:bg-accent/20 hover:text-white ${
                isActive 
                  ? 'text-white bg-accent/30 shadow-lg' 
                  : 'text-secondary-text hover:shadow-md'
              }`
            }
          >
            {({ isActive }) => (
              <>
                关于
                {isActive && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute inset-0 bg-accent/20 rounded-md -z-10"
                    initial={false}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  />
                )}
              </>
            )}
          </NavLink>
        </nav>

        {/* 移动端菜单按钮 */}
        <button
          className="md:hidden text-2xl p-2 rounded-md hover:bg-accent/20 transition-all duration-300"
          onClick={toggleMenu}
          aria-label="Toggle menu"
        >
          <motion.div
            animate={{ rotate: isMenuOpen ? 180 : 0 }}
            transition={{ duration: 0.3 }}
          >
            {isMenuOpen ? <FiX /> : <FiMenu />}
          </motion.div>
        </button>
      </div>

      {/* 移动端导航 */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="md:hidden absolute top-full left-0 w-full backdrop-blur-md bg-secondary/95 border-t border-accent/20 shadow-xl"
          >
            <div className="container mx-auto flex flex-col space-y-2 p-4">
              {categories.map((category) => (
                <NavLink
                  key={category.path}
                  to={category.path}
                  className={({ isActive }) => 
                    `py-3 px-4 rounded-md transition-all duration-300 hover:bg-accent/20 hover:text-white ${
                      isActive 
                        ? 'bg-accent/30 text-white shadow-md' 
                        : 'text-secondary-text'
                    }`
                  }
                  onClick={() => setIsMenuOpen(false)}
                >
                  {category.name}
                </NavLink>
              ))}
              <NavLink
                to="/videos"
                className={({ isActive }) => 
                  `py-3 px-4 rounded-md transition-all duration-300 hover:bg-accent/20 hover:text-white flex items-center ${
                    isActive 
                      ? 'bg-accent/30 text-white shadow-md' 
                      : 'text-secondary-text'
                  }`
                }
                onClick={() => setIsMenuOpen(false)}
              >
                <FiVideo className="mr-2" />
                视频库
              </NavLink>
              <NavLink
                to="/about"
                className={({ isActive }) => 
                  `py-3 px-4 rounded-md transition-all duration-300 hover:bg-accent/20 hover:text-white ${
                    isActive 
                      ? 'bg-accent/30 text-white shadow-md' 
                      : 'text-secondary-text'
                  }`
                }
                onClick={() => setIsMenuOpen(false)}
              >
                关于
              </NavLink>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}

export default Header 