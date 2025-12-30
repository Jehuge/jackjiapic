import React, { useEffect, useState } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import MasonryGallery from '../components/MasonryGallery'
import { FiFilter, FiX, FiRefreshCw, FiChevronLeft, FiChevronRight } from 'react-icons/fi'

const API_URL = 'https://www.jackjiapic.xyz/api/photos'
//const API_URL = 'http://localhost:4000/api/photos'

// 简单的内存缓存，缓存5分钟
const cache = new Map();
const CACHE_DURATION = 5 * 60 * 1000; // 5分钟
const categoryNames = {
  cityscape: '城市风光',
  people: '人物',
  animals: '动物',
  nature: '自然风光',
  video: '视频',
  snap: '随手拍'
}

// 每页显示的照片数
const PHOTOS_PER_PAGE = 15

function Gallery() {
  const { category } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [photos, setPhotos] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 1,
    currentPage: 1,
    pageSize: PHOTOS_PER_PAGE
  })
  const [filterOpen, setFilterOpen] = useState(false)
  const [filters, setFilters] = useState({
    camera: 'all',
    year: 'all',
  })
  
  // 重定向视频分类到视频页面
  useEffect(() => {
    if (category === 'video') {
      navigate('/videos');
    }
  }, [category, navigate]);
  
  // 加载照片
  const loadPhotos = async (pageNum = 1) => {
    setLoading(true)
    
    try {
      const params = new URLSearchParams({
        category,
        page: pageNum.toString(),
        pageSize: PHOTOS_PER_PAGE.toString()
      })
      
      const cacheKey = `${category}-${pageNum}-${PHOTOS_PER_PAGE}`;
      const now = Date.now();
      
      // 检查缓存
      if (cache.has(cacheKey)) {
        const cached = cache.get(cacheKey);
        if (now - cached.timestamp < CACHE_DURATION) {
          console.log('使用缓存数据:', cacheKey);
          const processedPhotos = processPhotos(cached.data.items)
          setPhotos(processedPhotos)
          setPage(pageNum)
          setPagination(cached.data.pagination)
          setLoading(false)
          return;
        } else {
          // 缓存过期，删除
          cache.delete(cacheKey);
        }
      }
      
      const response = await fetch(`${API_URL}?${params}`)
      const data = await response.json()
      
      if (data && data.items) {
        // 存储到缓存
        cache.set(cacheKey, {
          data: data,
          timestamp: now
        });
        
        const processedPhotos = processPhotos(data.items)
        setPhotos(processedPhotos)
        setPage(pageNum)
        setPagination(data.pagination)
      }
    } catch (err) {
      console.error('加载照片失败:', err)
    } finally {
      setLoading(false)
    }
  }
  
  // 处理照片数据
  const processPhotos = (photoData) => {
    // 字段映射，兼容后端返回的url/thumb_url
    const mapped = photoData.map(photo => {
      let exif = {};
      if (photo.exif) {
        try {
          exif = typeof photo.exif === 'string' ? JSON.parse(photo.exif) : photo.exif;
        } catch (e) {
          exif = {};
        }
      }
      
      // 优化URL处理，添加缓存友好的参数
      const addUrl = (url) => {
        if (!url) return '';
        // 移除时间戳参数，启用浏览器缓存
        try {
          const urlObj = new URL(url);
          urlObj.searchParams.delete('t');
          urlObj.searchParams.delete('timestamp');
          return urlObj.toString();
        } catch (e) {
          return url;
        }
      };
        
      // 兼容常用字段，保存原始URL但在缩略图中使用thumbnail
      return {
        ...photo,
        originalSrc: addUrl(photo.url), // 保存原始图像URL
        // 在缩略图中使用thumbnail
        src: addUrl(photo.thumb_url || photo.url),
        thumbnail: addUrl(photo.thumb_url),
        large: addUrl(photo.large_url),
        // 兼容 exif 字段
        model: exif.Model || '',
        aperture: exif.FNumber ? `f/${exif.FNumber}` : '',
        shutterSpeed: exif.ExposureTime ? exif.ExposureTime : '',
        iso: exif.ISO || exif.ISOSpeedRatings || '',
        make: exif.Make || '',
        year: exif.DateTimeOriginal || exif.CreateDate || '',
        exif, // 保留原始 exif 对象
      }
    });
    
    return mapped;
  }
  
  // 从URL中解析页码
  const getPageFromUrl = () => {
    const searchParams = new URLSearchParams(location.search);
    const pageParam = searchParams.get('page');
    return pageParam ? parseInt(pageParam, 10) : 1;
  };

  // 更新URL中的页码
  const updateUrlWithPage = (pageNum) => {
    const searchParams = new URLSearchParams(location.search);
    searchParams.set('page', pageNum.toString());
    navigate(`${location.pathname}?${searchParams.toString()}`, { replace: true });
  };
  
  useEffect(() => {
    if (!categoryNames[category]) {
      navigate('/gallery/cityscape')
      return
    }
    
    // 从URL中获取页码（如果有）
    const pageFromUrl = getPageFromUrl();
    
    // 设置当前页码
    setPage(pageFromUrl);
    
    // 加载指定页数据
    loadPhotos(pageFromUrl);
  }, [category, location.search, navigate])
  
  // 恢复滚动位置
  useEffect(() => {
    const savedScrollPosition = sessionStorage.getItem('galleryScrollPosition');
    const savedCategory = sessionStorage.getItem('galleryCurrentCategory');
    
    if (savedScrollPosition && savedCategory === category && !loading) {
      // 延迟恢复滚动位置，确保图片已加载
      const timeoutId = setTimeout(() => {
        window.scrollTo({
          top: parseInt(savedScrollPosition),
          behavior: 'smooth'
        });
        // 清除保存的滚动位置，避免重复使用
        sessionStorage.removeItem('galleryScrollPosition');
      }, 100);
      
      return () => clearTimeout(timeoutId);
    }
  }, [category, loading, photos])
  
  // 处理页码变化
  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > pagination.totalPages || newPage === page) return
    setPage(newPage)
    updateUrlWithPage(newPage); // 更新URL
    loadPhotos(newPage)
    // 滚动到页面顶部
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  
  // 应用过滤器
  const filteredPhotos = photos.filter(photo => {
    if (filters.camera !== 'all' && photo.make !== filters.camera) return false
    if (filters.year !== 'all' && photo.year !== filters.year) return false
    return true
  })
  
  // 提取过滤器选项
  const cameraOptions = ['all', ...new Set(photos.map(photo => photo.make).filter(Boolean))]
  const yearOptions = ['all', ...new Set(photos.map(photo => photo.year).filter(Boolean))]
  
  // 处理过滤器变化
  const handleFilterChange = (type, value) => {
    setFilters(prev => ({
      ...prev,
      [type]: value
    }))
  }
  
  // 生成页码数组
  const getPagination = () => {
    const pages = []
    const maxVisiblePages = 5 // 最多显示5个页码
    const totalPages = pagination.totalPages;
    
    // 如果总页数小于等于最大显示页码数，则显示所有页码
    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i)
      }
    } else {
      // 当前页在前3页
      if (page <= 3) {
        for (let i = 1; i <= 5; i++) {
          pages.push(i)
        }
      } 
      // 当前页在后3页
      else if (page >= totalPages - 2) {
        for (let i = totalPages - 4; i <= totalPages; i++) {
          pages.push(i)
        }
      } 
      // 当前页在中间
      else {
        for (let i = page - 2; i <= page + 2; i++) {
          pages.push(i)
        }
      }
    }
    
    return pages
  }
  
  if (loading && page === 1) {
    return <div className="text-center py-20 text-secondary-text">加载中...</div>
  }

  if (!photos.length) {
    return <div className="text-center py-20 text-secondary-text">暂无图片</div>
  }

  return (
    <div className="pt-24 pb-16 min-h-screen">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex justify-between items-center mb-10">
            <motion.h1 
              className="text-3xl font-bold bg-gradient-to-r from-primary-text via-accent to-primary-text bg-clip-text text-transparent"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              {categoryNames[category]}
            </motion.h1>
            
            <div className="flex items-center gap-2">
              {/* 添加刷新按钮 */}
              <motion.button 
                className="flex items-center p-3 rounded-md backdrop-blur-sm bg-secondary/50 border border-accent/20 hover:bg-accent/20 transition-all duration-300 shadow-md hover:shadow-lg"
                onClick={() => loadPhotos(page)}
                disabled={loading}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <FiRefreshCw className={`mr-2 ${loading ? 'animate-spin' : ''}`} />
                {loading ? '刷新中' : '刷新'}
              </motion.button>
              
              <motion.button 
                className="flex items-center p-3 rounded-md backdrop-blur-sm bg-secondary/50 border border-accent/20 hover:bg-accent/20 transition-all duration-300 shadow-md hover:shadow-lg"
                onClick={() => setFilterOpen(!filterOpen)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                {filterOpen ? <FiX className="mr-2" /> : <FiFilter className="mr-2" />}
                {filterOpen ? '关闭筛选' : '筛选'}
              </motion.button>
            </div>
          </div>
          
          {/* 筛选面板 */}
          <AnimatePresence>
            {filterOpen && (
              <motion.div 
                initial={{ opacity: 0, height: 0, y: -20 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0, y: -20 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="backdrop-blur-md bg-secondary/80 border border-accent/20 rounded-xl p-6 mb-8 shadow-xl"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-lg font-medium mb-3 text-primary-text">相机型号</h3>
                    <div className="flex flex-wrap gap-2">
                      {cameraOptions.map(option => (
                        <motion.button
                          key={option}
                          className={`px-4 py-2 rounded-full text-sm transition-all duration-300 ${
                            filters.camera === option 
                              ? 'bg-accent text-white shadow-lg' 
                              : 'bg-accent/20 text-secondary-text hover:bg-accent/30 hover:text-white'
                          }`}
                          onClick={() => handleFilterChange('camera', option)}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          {option === 'all' ? '全部' : option}
                        </motion.button>
                      ))}
                    </div>
                  </div>
                  
                  {/* <div>
                    <h3 className="text-lg font-medium mb-3">拍摄年份</h3>
                    <div className="flex flex-wrap gap-2">
                      {yearOptions.map(option => (
                        <button
                          key={option}
                          className={`px-3 py-1 rounded-full text-sm ${
                            filters.year === option 
                              ? 'bg-accent text-white' 
                              : 'bg-accent/20 text-secondary-text hover:bg-accent/30'
                          }`}
                          onClick={() => handleFilterChange('year', option)}
                        >
                          {option === 'all' ? '全部' : option}
                        </button>
                      ))}
                    </div>
                  </div> */}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          
          {/* 图片总数和当前页信息 */}
          <motion.div 
            className="mb-6 text-sm text-secondary-text backdrop-blur-sm bg-secondary/30 rounded-lg p-3 border border-accent/10"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <span>共 {pagination.total} 张图片</span>
            {pagination.totalPages > 1 && <span> · 第 {page}/{pagination.totalPages} 页</span>}
          </motion.div>
          
          {/* 作品展示 */}
          {filteredPhotos.length > 0 ? (
            <>
              <MasonryGallery 
                photos={filteredPhotos} 
                category={category}
              />
              
              {/* 分页导航 */}
              {pagination.totalPages > 1 && (
                <motion.div 
                  className="mt-12 flex justify-center"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.3 }}
                >
                  <div className="flex items-center gap-2 backdrop-blur-sm bg-secondary/50 rounded-xl p-2 border border-accent/20 shadow-lg">
                    <motion.button 
                      onClick={() => handlePageChange(page - 1)}
                      disabled={page === 1 || loading}
                      className={`p-3 rounded-md flex items-center justify-center transition-all duration-300 ${
                        page === 1 || loading
                          ? 'text-gray-400 cursor-not-allowed'
                          : 'hover:bg-accent/20 hover:text-white'
                      }`}
                      aria-label="上一页"
                      whileHover={{ scale: page !== 1 && !loading ? 1.1 : 1 }}
                      whileTap={{ scale: page !== 1 && !loading ? 0.9 : 1 }}
                    >
                      <FiChevronLeft size={20} />
                    </motion.button>
                    
                    {getPagination().map(pageNum => (
                      <motion.button 
                        key={pageNum}
                        onClick={() => handlePageChange(pageNum)}
                        disabled={loading}
                        className={`w-12 h-12 rounded-md flex items-center justify-center transition-all duration-300 ${
                          pageNum === page
                            ? 'bg-accent text-white shadow-lg'
                            : 'hover:bg-accent/20 hover:text-white'
                        }`}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                      >
                        {pageNum}
                      </motion.button>
                    ))}
                    
                    <motion.button 
                      onClick={() => handlePageChange(page + 1)}
                      disabled={page === pagination.totalPages || loading}
                      className={`p-3 rounded-md flex items-center justify-center transition-all duration-300 ${
                        page === pagination.totalPages || loading
                          ? 'text-gray-400 cursor-not-allowed'
                          : 'hover:bg-accent/20 hover:text-white'
                      }`}
                      aria-label="下一页"
                      whileHover={{ scale: page !== pagination.totalPages && !loading ? 1.1 : 1 }}
                      whileTap={{ scale: page !== pagination.totalPages && !loading ? 0.9 : 1 }}
                    >
                      <FiChevronRight size={20} />
                    </motion.button>
                  </div>
                </motion.div>
              )}
            </>
          ) : (
            <motion.div 
              className="h-96 flex justify-center items-center"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
            >
              <div className="backdrop-blur-md bg-secondary/50 rounded-xl p-8 border border-accent/20 shadow-xl">
                <p className="text-secondary-text">没有找到符合条件的照片</p>
              </div>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  )
}

export default Gallery 