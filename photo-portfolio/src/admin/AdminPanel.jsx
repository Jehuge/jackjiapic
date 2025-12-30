import React, { useState, useEffect, useRef } from 'react';
import { FiChevronLeft, FiChevronRight, FiRefreshCw } from 'react-icons/fi';

const API_URL = 'https://www.jackjiapic.xyz/api';
//const API_URL = 'http://localhost:4000/api';
const categories = [
  { value: 'cityscape', label: '城市风光' },
  { value: 'people', label: '人物' },
  { value: 'animals', label: '动物' },
  { value: 'nature', label: '自然风光' },
  { value: 'video', label: '视频' },
  { value: 'snap', label: '随手拍' },
];

export default function AdminPanel() {
  const [selectedCategory, setSelectedCategory] = useState(categories[0].value);
  const [photos, setPhotos] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 1,
    currentPage: 1,
    pageSize: 20
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [editingPhoto, setEditingPhoto] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: ''
  });
  
  // 合并同步和CDN转换状态
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [syncProgress, setSyncProgress] = useState(null);
  const [syncResults, setSyncResults] = useState(null);

  // 添加删除相关状态
  const [photoToDelete, setPhotoToDelete] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  
  // 添加CDN URL转换函数
  const [isConvertingUrls, setIsConvertingUrls] = useState(false);
  const [convertResults, setConvertResults] = useState(null);
  
  const fetchPhotos = async (category, page = 1) => {
    setLoading(true);
    // 添加时间戳参数以防止缓存
    const timestamp = Date.now();
    try {
      const res = await fetch(`${API_URL}/photos?category=${category}&page=${page}&pageSize=20&_t=${timestamp}`, {
        credentials: 'include'
      });
      if (!res.ok) throw new Error(`获取图片失败: ${res.status}`);
      const data = await res.json();
      
      // 处理新的API响应格式
      if (data && data.items) {
        // 新API格式
        setPhotos(data.items);
        setPagination(data.pagination || {
          total: data.items.length,
          totalPages: 1,
          currentPage: page,
          pageSize: 20
        });
      } else if (Array.isArray(data)) {
        // 兼容旧API格式
        setPhotos(data);
        setPagination({
          total: data.length,
          totalPages: 1,
          currentPage: page,
          pageSize: data.length
        });
      }
    } catch (error) {
      console.error("获取图片失败:", error);
      // 在UI上显示错误
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1); // 切换分类时重置到第一页
    fetchPhotos(selectedCategory, 1);
  }, [selectedCategory]);
  
  // 处理页码变化
  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > pagination.totalPages || newPage === currentPage || loading) return;
    setCurrentPage(newPage);
    fetchPhotos(selectedCategory, newPage);
    // 滚动到页面顶部
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  
  // 生成页码数组
  const getPagination = () => {
    const pages = [];
    const maxVisiblePages = 5; // 最多显示5个页码
    const totalPages = pagination.totalPages;
    
    // 如果总页数小于等于最大显示页码数，则显示所有页码
    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // 当前页在前3页
      if (currentPage <= 3) {
        for (let i = 1; i <= 5; i++) {
          pages.push(i);
        }
      } 
      // 当前页在后3页
      else if (currentPage >= totalPages - 2) {
        for (let i = totalPages - 4; i <= totalPages; i++) {
          pages.push(i);
        }
      } 
      // 当前页在中间
      else {
        for (let i = currentPage - 2; i <= currentPage + 2; i++) {
          pages.push(i);
        }
      }
    }
    
    return pages;
  };
  
  const openEditModal = (photo) => {
    setEditingPhoto(photo);
    setFormData({
      title: photo.title || '',
      description: photo.description || ''
    });
    setIsModalOpen(true);
  };
  
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // 添加时间戳防止缓存
      const timestamp = Date.now();
      const response = await fetch(`${API_URL}/photos/${editingPhoto.id}?_t=${timestamp}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0',
        },
        credentials: 'include',
        body: JSON.stringify(formData),
      });
      
      if (response.ok) {
        const result = await response.json();
        
        // 使用服务器返回的最新数据更新本地状态
        if (result.photo) {
          setPhotos(photos.map(photo => 
            photo.id === editingPhoto.id ? result.photo : photo
          ));
        } else {
          // 如果服务器没有返回更新后的照片数据，手动更新本地状态
          setPhotos(photos.map(photo => 
            photo.id === editingPhoto.id 
              ? { ...photo, ...formData } 
              : photo
          ));
        }
        
        setIsModalOpen(false);
      } else {
        alert('更新失败');
      }
    } catch (error) {
      console.error('更新照片信息失败:', error);
      alert('更新失败');
    }
  };

  // 打开删除确认弹窗
  const openDeleteModal = (photo) => {
    setPhotoToDelete(photo);
    setIsDeleteModalOpen(true);
  };
  
  // 处理删除图片
  const handleDeletePhoto = async () => {
    if (!photoToDelete || isDeleting) return;
    
    setIsDeleting(true);
    try {
      const timestamp = Date.now();
      const response = await fetch(`${API_URL}/photos/${photoToDelete.id}?_t=${timestamp}`, {
        method: 'DELETE',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0',
        },
        credentials: 'include'
      });
      
      if (response.ok) {
        // 从状态中移除已删除的图片
        setPhotos(photos.filter(photo => photo.id !== photoToDelete.id));
        
        // 更新分页信息
        setPagination(prev => {
          const newTotal = prev.total - 1;
          const newTotalPages = Math.ceil(newTotal / prev.pageSize);
          
          // 如果当前页已经没有照片，且不是第一页，则退回到上一页
          if (photos.length <= 1 && currentPage > 1) {
            // 延迟执行以确保状态更新完成
            setTimeout(() => {
              handlePageChange(currentPage - 1);
            }, 100);
          }
          
          // 如果删除后总页数变化，可能需要刷新当前页
          if (newTotalPages < prev.totalPages && currentPage > newTotalPages) {
            // 延迟执行以确保状态更新完成
            setTimeout(() => {
              fetchPhotos(selectedCategory, newTotalPages);
            }, 100);
            return {
              ...prev,
              total: newTotal,
              totalPages: newTotalPages,
              currentPage: newTotalPages
            };
          }
          
          return {
            ...prev,
            total: newTotal,
            totalPages: newTotalPages
          };
        });
        
        setIsDeleteModalOpen(false);
        setPhotoToDelete(null);
      } else {
        console.error('删除图片失败');
        alert('删除图片失败: ' + response.statusText);
      }
    } catch (error) {
      console.error('删除图片出错:', error);
      alert('删除图片出错: ' + error.message);
    } finally {
      setIsDeleting(false);
    }
  };

  // 合并同步和CDN转换为一个函数
  const handleSyncAndConvert = async () => {
    try {
      setIsSyncingAll(true);
      setSyncResults(null);
      setSyncProgress({ stage: 'start', message: '正在开始同步...' });
      // 1. 先同步
      const timestamp = Date.now();
      const response = await fetch(`${API_URL}/sync-all?_t=${timestamp}`, {
        method: 'POST',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0',
        },
        credentials: 'include'
      });
      // 处理响应数据流
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let syncResult = null;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value);
        const lines = chunk.split('\n\n');
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const eventData = JSON.parse(line.substring(6));
              if (eventData.type === 'progress') {
                setSyncProgress(eventData);
              } else if (eventData.type === 'complete') {
                setSyncProgress({ stage: 'complete', message: '同步完成！' });
                syncResult = eventData;
              } else if (eventData.type === 'error') {
                setSyncProgress({ stage: 'error', message: `同步出错：${eventData.message}` });
                syncResult = eventData;
              }
            } catch (e) {
              // 忽略解析失败
            }
          }
        }
      }
      // 2. 再转换CDN
      setSyncProgress({ stage: 'cdn', message: '正在转换CDN URL...' });
      const cdnRes = await fetch(`${API_URL}/convert-to-cdn?_t=${Date.now()}`, {
        method: 'POST',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0',
        },
        credentials: 'include'
      });
      const cdnResult = await cdnRes.json();
      // 合并结果
      setSyncResults({ sync: syncResult, cdn: cdnResult });
      setSyncProgress({ stage: 'done', message: '同步和CDN转换完成' });
      // 刷新图片
      await fetchPhotos(selectedCategory, currentPage);
    } catch (error) {
      console.error('同步或CDN转换出错:', error);
      setSyncResults({ error: error.message });
      setSyncProgress({ stage: 'error', message: `同步或CDN转换出错：${error.message}` });
    } finally {
      setIsSyncingAll(false);
    }
  };
  
  // 强制刷新数据库
  const forceRefresh = async () => {
    if (!confirm('确定要强制刷新数据库吗？这将重建所有数据。')) return;
    
    try {
      const timestamp = Date.now();
      const response = await fetch(`${API_URL}/refresh-db?_t=${timestamp}`, {
        method: 'POST',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0',
        },
        credentials: 'include'
      });
      
      if (response.ok) {
        alert('数据库已重建，正在刷新数据...');
        // 重置到第一页
        setCurrentPage(1);
        fetchPhotos(selectedCategory, 1);
      } else {
        alert('刷新数据库失败');
      }
    } catch (error) {
      console.error('刷新数据库失败:', error);
      alert('刷新数据库失败: ' + error.message);
    }
  };

  // 渲染同步进度条组件
  const renderSyncProgress = () => {
    if (!syncProgress) return null;
    
    let barColor = 'bg-blue-500';
    if (syncProgress.stage === 'error') barColor = 'bg-red-500';
    if (syncProgress.stage === 'complete') barColor = 'bg-green-500';
    if (syncProgress.stage === 'cdn') barColor = 'bg-purple-500';
    
    // 计算进度百分比
    let percentage = syncProgress.percentage || 0;
    
    // 根据阶段设置不同的进度显示
    let progressText = syncProgress.message || syncProgress.stage;
    if (syncProgress.stage === 'progress' && syncProgress.processed && syncProgress.added !== undefined) {
      progressText = `处理中: 已处理 ${syncProgress.processed} 个，新增 ${syncProgress.added} 个，跳过 ${syncProgress.skipped || 0} 个，失败 ${syncProgress.failed || 0} 个`;
      // 如果有总数，计算百分比
      if (syncProgress.total) {
        percentage = Math.round((syncProgress.processed / syncProgress.total) * 100);
      }
    }
    
    return (
      <div className="mt-4 mb-2">
        <div className="flex justify-between mb-1 text-xs">
          <span className="font-medium">{progressText}</span>
          <span>{percentage}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2.5">
          <div 
            className={`h-2.5 rounded-full ${barColor}`} 
            style={{ width: `${percentage}%` }}
          ></div>
        </div>
      </div>
    );
  };

  // 添加CDN URL转换函数
  const handleConvertToCdn = async () => {
    try {
      setIsConvertingUrls(true);
      setConvertResults(null);
      
      const timestamp = Date.now();
      const response = await fetch(`${API_URL}/convert-to-cdn?_t=${timestamp}`, {
        method: 'POST',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0',
        },
        credentials: 'include'
      });
      
      if (!response.ok) {
        throw new Error(`转换URL失败: ${response.status} ${response.statusText}`);
      }
      
      const result = await response.json();
      setConvertResults(result);
      
      // 刷新照片列表
      await fetchPhotos(selectedCategory);
    } catch (error) {
      console.error('转换URL失败:', error);
      setConvertResults({ success: false, error: error.message });
    } finally {
      setIsConvertingUrls(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">图片上传后台</h2>
          <p className="text-gray-500">管理和上传您的摄影作品</p>
        </div>
        
        {/* 新增：顶部缓存刷新按钮 */}
        <div className="text-right mb-4">
          <button
            onClick={forceRefresh}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm leading-5 font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            刷新缓存
          </button>
        </div>
        

        
        {/* 系统维护工具区 */}
        <div className="bg-white shadow rounded-lg p-6 mb-8">
          <h3 className="text-lg font-medium text-gray-900 mb-4">系统维护工具</h3>
          {/* 合并同步和CDN转换按钮 */}
          <div className="mb-6 border-2 border-blue-200 rounded-lg p-5 bg-blue-50">
            <h4 className="font-medium text-blue-800 mb-2">一键同步并转换CDN</h4>
            <p className="text-sm text-blue-600 mb-4">
              一键同步OSS和数据库，并将所有图片/视频URL转换为CDN地址。自动检测并删除OSS中已删除的图片记录、添加新图片到数据库、修复缺失的缩略图URL和EXIF数据、清理重复记录，并转换为CDN HTTPS URL。
            </p>
            <button
              onClick={handleSyncAndConvert}
              disabled={isSyncingAll}
              className={`w-full text-white py-3 px-4 rounded-md font-medium ${
                isSyncingAll
                  ? 'bg-blue-400 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {isSyncingAll ? '同步并转换中...' : '一键同步并转换CDN'}
            </button>
            {/* 进度条 */}
            {isSyncingAll && renderSyncProgress()}
            {/* 结果提示 */}
            {syncResults && (
              <div className={`mt-4 p-4 rounded-md text-sm ${
                syncResults.cdn?.success ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
              }`}>
                {syncResults.error ? (
                  <>同步或CDN转换失败：{syncResults.error}</>
                ) : (
                  <>
                    <div className="font-medium mb-2">同步结果：</div>
                    {syncResults.sync && (
                      <ul className="list-disc ml-4 mb-2">
                        <li>已删除 {syncResults.sync.stats?.deleted || 0} 条不存在于OSS的记录</li>
                        <li>已添加 {syncResults.sync.stats?.added || 0} 个新图片</li>
                        <li>已更新 {syncResults.sync.stats?.updated || 0} 条记录的缩略图URL</li>
                        <li>已更新 {syncResults.sync.stats?.exifUpdated || 0} 张图片的EXIF数据</li>
                        <li>已清理 {syncResults.sync.stats?.duplicatesRemoved || 0} 条重复记录</li>
                        <li>已跳过 {syncResults.sync.stats?.skipped || 0} 个已处理的图片</li>
                        <li>处理失败 {syncResults.sync.stats?.failed || 0} 个图片</li>
                        <li>总共处理 {syncResults.sync.stats?.processed || 0} 个图片</li>
                      </ul>
                    )}
                    <div className="font-medium mb-2">CDN转换结果：</div>
                    {syncResults.cdn && (
                      <ul className="list-disc ml-4">
                        <li>已更新照片记录: {syncResults.cdn.results?.photos?.updated || 0} 条</li>
                        <li>已更新视频记录: {syncResults.cdn.results?.videos?.updated || 0} 条</li>
                        {syncResults.cdn.results?.photos?.errors?.length > 0 && (
                          <li className="text-red-600">照片转换错误: {syncResults.cdn.results.photos.errors.length} 条</li>
                        )}
                        {syncResults.cdn.results?.videos?.errors?.length > 0 && (
                          <li className="text-red-600">视频转换错误: {syncResults.cdn.results.videos.errors.length} 条</li>
                        )}
                      </ul>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
        
        <div className="bg-white shadow rounded-lg p-6 mb-8">
          <h3 className="text-lg font-medium text-gray-900 mb-4">图片管理</h3>
          <div className="flex gap-2 items-center mb-6">
            <label className="text-sm font-medium text-gray-700">查看分类：</label>
            <div className="relative inline-block w-64">
              <select 
                value={selectedCategory} 
                onChange={e => setSelectedCategory(e.target.value)}
                className="block appearance-none w-full bg-white border border-gray-300 hover:border-gray-400 px-4 py-2 pr-8 rounded shadow leading-tight focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
              >
                {categories.map(c => (
                  <option 
                    key={c.value} 
                    value={c.value}
                    className="text-gray-900"
                  >
                    {c.label}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
                <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                  <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/>
                </svg>
              </div>
            </div>
          </div>
          
          {loading ? (
            <div className="text-center py-10">
              <FiRefreshCw className="animate-spin h-8 w-8 mx-auto text-gray-400" />
              <p className="mt-2 text-gray-500">加载中...</p>
            </div>
          ) : photos.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 rounded-lg">
              <p className="text-gray-500">当前分类没有图片</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 mt-6">
              {photos.map((img, idx) => (
                <div key={img.id || idx} className="group">
                  <div className="relative overflow-hidden rounded-lg shadow-sm transition-shadow duration-300 group-hover:shadow-md bg-white">
                    <img 
                      src={img.thumb_url} 
                      alt={img.title} 
                      className="w-full h-40 object-cover"
                      loading="lazy" 
                    />
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-opacity duration-300"></div>
                    <div className="absolute bottom-2 right-2 flex gap-1">
                      <button 
                        onClick={() => openEditModal(img)}
                        className="bg-white bg-opacity-75 hover:bg-opacity-100 p-1 rounded shadow text-xs"
                      >
                        编辑
                      </button>
                      <button 
                        onClick={() => openDeleteModal(img)}
                        className="bg-white bg-opacity-75 hover:bg-opacity-100 p-1 rounded shadow text-xs text-red-600 hover:text-red-800"
                      >
                        删除
                      </button>
                    </div>
                  </div>
                  <div className="pt-2">
                    <p className="text-sm font-medium text-gray-900 truncate">{img.title || '无标题'}</p>
                    <p className="text-xs text-gray-500">{img.category}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 分页统计信息 */}
        <div className="text-sm text-gray-500">
          共 {pagination.total} 张图片，当前显示第 {pagination.currentPage} 页，共 {pagination.totalPages} 页
        </div>
        
        {/* 分页控件 */}
        {pagination.totalPages > 1 && (
          <div className="flex justify-center mt-8">
            <div className="flex items-center space-x-2">
              <button 
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1 || loading}
                className={`p-2 rounded-md flex items-center justify-center ${
                  currentPage === 1 || loading
                    ? 'text-gray-400 cursor-not-allowed'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
                aria-label="上一页"
              >
                <FiChevronLeft size={20} />
              </button>
              
              {getPagination().map(pageNum => (
                <button 
                  key={pageNum}
                  onClick={() => handlePageChange(pageNum)}
                  disabled={loading}
                  className={`w-10 h-10 rounded-md flex items-center justify-center ${
                    pageNum === currentPage
                      ? 'bg-blue-500 text-white'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {pageNum}
                </button>
              ))}
              
              <button 
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === pagination.totalPages || loading}
                className={`p-2 rounded-md flex items-center justify-center ${
                  currentPage === pagination.totalPages || loading
                    ? 'text-gray-400 cursor-not-allowed'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
                aria-label="下一页"
              >
                <FiChevronRight size={20} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 编辑图片弹窗 */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-medium text-gray-900 mb-4">编辑图片信息</h3>
            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">标题</label>
                <input
                  type="text"
                  id="title"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                />
              </div>
              <div className="mb-4">
                <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">描述</label>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows={4}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                ></textarea>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"
                >
                  保存
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 删除确认弹窗 */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-medium text-gray-900 mb-4">确认删除</h3>
            <p className="text-gray-700 mb-6">
              您确定要删除这张图片吗？此操作将从OSS存储中删除原图、缩略图和大图，且不可恢复。
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md"
                disabled={isDeleting}
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleDeletePhoto}
                className={`px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-md ${
                  isDeleting ? 'opacity-70 cursor-not-allowed' : ''
                }`}
                disabled={isDeleting}
              >
                {isDeleting ? '删除中...' : '确认删除'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 全局样式修复 */}
      <style jsx global>{`
        /* 确保所有复选框和表单元素的文字颜色可见 */
        input[type="checkbox"] + label,
        input[type="radio"] + label,
        input[type="checkbox"]::after,
        input[type="radio"]::after,
        .checkbox-label,
        .radio-label {
          color: #1f2937 !important; /* 深灰色文本确保可见性 */
        }
        
        /* 确保下拉菜单选项文字可见 */
        select option {
          color: #1f2937 !important;
          background-color: white !important;
        }
        
        /* 确保输入框文字颜色为黑色 */
        input, textarea, select {
          color: #1f2937 !important;
        }
      `}</style>
    </div>
  );
} 