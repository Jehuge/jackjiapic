import React, { useState, useEffect } from 'react';
import { FiVideo, FiEdit2, FiTrash2, FiRefreshCw, FiUpload } from 'react-icons/fi';

const API_URL = 'https://www.jackjiapic.xyz/api';
//const API_URL = 'http://localhost:4000/api';

export default function AdminVideoPanel() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingVideo, setEditingVideo] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: ''
  });
  const [videoToDelete, setVideoToDelete] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncResults, setSyncResults] = useState(null);
  
  // 文件上传状态
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const fileInputRef = React.useRef(null);
  
  const fetchVideos = async () => {
    try {
      const timestamp = Date.now();
      const res = await fetch(`${API_URL}/videos?_t=${timestamp}`, {
        credentials: 'include'
      });
      if (!res.ok) throw new Error(`获取视频失败: ${res.status}`);
      const data = await res.json();
      setVideos(data);
    } catch (error) {
      console.error("获取视频失败:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVideos();
  }, []);
  
  const openEditModal = (video) => {
    setEditingVideo(video);
    setFormData({
      title: video.title || '',
      description: video.description || ''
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
      setIsUpdating(true);
      const timestamp = Date.now();
      const response = await fetch(`${API_URL}/videos/${editingVideo.id}?_t=${timestamp}`, {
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
        
        // 更新本地状态
        if (result.video) {
          setVideos(videos.map(video => 
            video.id === editingVideo.id ? result.video : video
          ));
        } else {
          setVideos(videos.map(video => 
            video.id === editingVideo.id 
              ? { ...video, ...formData } 
              : video
          ));
        }
        
        setIsModalOpen(false);
      } else {
        console.error('更新视频信息失败');
        alert('更新失败: ' + response.statusText);
      }
    } catch (error) {
      console.error('更新视频信息出错:', error);
      alert('更新出错: ' + error.message);
    } finally {
      setIsUpdating(false);
    }
  };

  // 打开删除确认弹窗
  const openDeleteModal = (video) => {
    setVideoToDelete(video);
    setIsDeleteModalOpen(true);
  };
  
  // 处理删除视频
  const handleDeleteVideo = async () => {
    if (!videoToDelete || isDeleting) return;
    
    setIsDeleting(true);
    try {
      const timestamp = Date.now();
      const response = await fetch(`${API_URL}/videos/${videoToDelete.id}?_t=${timestamp}`, {
        method: 'DELETE',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0',
        },
        credentials: 'include'
      });
      
      if (response.ok) {
        // 从状态中移除已删除的视频
        setVideos(videos.filter(video => video.id !== videoToDelete.id));
        setIsDeleteModalOpen(false);
        setVideoToDelete(null);
      } else {
        console.error('删除视频失败');
        alert('删除视频失败: ' + response.statusText);
      }
    } catch (error) {
      console.error('删除视频出错:', error);
      alert('删除视频出错: ' + error.message);
    } finally {
      setIsDeleting(false);
    }
  };

  // 同步视频
  const handleSyncVideos = async () => {
    if (isSyncing) return;
    
    setIsSyncing(true);
    setSyncResults(null);
    try {
      const timestamp = Date.now();
      const response = await fetch(`${API_URL}/sync-videos?_t=${timestamp}`, {
        method: 'POST',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0',
        },
        credentials: 'include'
      });
      
      const result = await response.json();
      console.log('视频同步响应:', result);
      
      if (response.ok) {
        setSyncResults(result);
        // 刷新视频列表
        await fetchVideos();
        
        // 显示更详细的结果信息
        if (result.result) {
          const details = result.result;
          setSyncResults({
            ...result,
            detailedMessage: `同步完成！发现 ${details.processed} 个视频，
              新增 ${details.added} 个视频，
              更新 ${details.updated || 0} 个视频，
              删除 ${details.deleted || 0} 个不存在视频，
              跳过 ${details.skipped} 个已存在的视频。`
          });
        }
      } else {
        console.error('同步视频失败:', result);
        setSyncResults({ 
          success: false, 
          message: `同步失败: ${result.error || response.statusText}` 
        });
      }
    } catch (error) {
      console.error('同步视频出错:', error);
      setSyncResults({ 
        success: false, 
        message: `同步出错: ${error.message}` 
      });
    } finally {
      setIsSyncing(false);
    }
  };

  // 处理视频上传
  const handleFileChange = (e) => {
    if (e.target.files.length > 0) {
      const file = e.target.files[0];
      uploadVideo(file);
    }
  };

  const uploadVideo = async (file) => {
    if (isUploading) return;
    
    setIsUploading(true);
    setUploadProgress(0);
    setUploadError(null);
    
    try {
      const formData = new FormData();
      formData.append('video', file);
      formData.append('title', file.name.split('.')[0]);
      
      const xhr = new XMLHttpRequest();
      
      // 处理上传进度
      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) {
          const progress = Math.round((event.loaded / event.total) * 100);
          setUploadProgress(progress);
        }
      });
      
      // 创建Promise包装XHR请求
      const uploadPromise = new Promise((resolve, reject) => {
        xhr.onreadystatechange = function() {
          if (xhr.readyState === 4) {
            if (xhr.status >= 200 && xhr.status < 300) {
              resolve(JSON.parse(xhr.responseText));
            } else {
              reject(new Error('Upload failed with status: ' + xhr.status));
            }
          }
        };
        
        xhr.open('POST', `${API_URL}/upload-video`, true);
        xhr.send(formData);
      });
      
      const response = await uploadPromise;
      
      // 成功上传，刷新列表
      fetchVideos();
      
      // 重置文件输入
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      
      alert('视频上传成功');
    } catch (error) {
      console.error('上传视频失败:', error);
      setUploadError(error.message);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="bg-white shadow rounded-lg p-6 mb-8">
      <h3 className="text-lg font-medium text-gray-900 mb-4">视频管理</h3>
      
      {/* 上传和同步按钮 */}
      <div className="flex flex-wrap gap-4 mb-6">
        <div className="relative">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="video/*"
            className="hidden"
            id="videoUpload"
            disabled={isUploading}
          />
          <label
            htmlFor="videoUpload"
            className={`inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white ${
              isUploading ? 'bg-indigo-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 cursor-pointer'
            } focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500`}
          >
            <FiUpload className="mr-2" />
            {isUploading ? `上传中 ${uploadProgress}%` : '上传视频'}
          </label>
        </div>
        
        <button
          onClick={handleSyncVideos}
          disabled={isSyncing}
          className={`inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white ${
            isSyncing ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'
          } focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500`}
        >
          <FiRefreshCw className={`mr-2 ${isSyncing ? 'animate-spin' : ''}`} />
          {isSyncing ? '同步中...' : '同步OSS视频'}
        </button>
      </div>
      
      {/* 上传错误提示 */}
      {uploadError && (
        <div className="mb-4 p-4 bg-red-50 text-red-800 rounded-md">
          上传失败: {uploadError}
        </div>
      )}
      
      {/* 同步结果提示 */}
      {syncResults && (
        <div className={`mb-6 p-4 rounded-md text-sm ${
          syncResults.success ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
        }`}>
          {/* 显示详细结果或简单消息 */}
          {syncResults.detailedMessage ? (
            <div>
              <p className="font-medium mb-2">{syncResults.message}</p>
              <p>{syncResults.detailedMessage}</p>
              {/* 新增视频列表 */}
              {syncResults.result?.newVideos?.length > 0 && (
                <div className="mt-2">
                  <p className="font-medium">新增视频:</p>
                  <ul className="list-disc pl-5 mt-1">
                    {syncResults.result.newVideos.slice(0, 5).map((video, idx) => (
                      <li key={idx}>
                        {video.title} 
                        {video.has_thumbnail && <span className="text-green-600"> (已生成缩略图)</span>}
                        {video.has_compressed && <span className="text-green-600"> (已生成压缩版)</span>}
                      </li>
                    ))}
                    {syncResults.result.newVideos.length > 5 && (
                      <li>...等 {syncResults.result.newVideos.length - 5} 个更多视频</li>
                    )}
                  </ul>
                </div>
              )}
              {/* 更新视频列表 */}
              {syncResults.result?.updatedVideos?.length > 0 && (
                <div className="mt-2">
                  <p className="font-medium">更新视频:</p>
                  <p className="mb-1">已为 {syncResults.result.updated} 个视频生成缩略图或压缩版本</p>
                  <ul className="list-disc pl-5 mt-1">
                    {syncResults.result.updatedVideos.slice(0, 5).map((video, idx) => (
                      <li key={idx}>
                        ID: {video.id}
                        {video.has_thumbnail && <span className="text-green-600"> (已生成缩略图)</span>}
                        {video.has_compressed && <span className="text-green-600"> (已生成压缩版)</span>}
                      </li>
                    ))}
                    {syncResults.result.updatedVideos.length > 5 && (
                      <li>...等 {syncResults.result.updatedVideos.length - 5} 个更多视频</li>
                    )}
                  </ul>
                </div>
              )}
              {/* 删除视频列表 */}
              {syncResults.result?.deleted > 0 && (
                <div className="mt-2">
                  <p className="font-medium">已删除视频:</p>
                  <p>从数据库中删除了 {syncResults.result.deleted} 个OSS中已不存在的视频记录</p>
                </div>
              )}
            </div>
          ) : (
            syncResults.message
          )}
        </div>
      )}
      
      {/* 视频列表 */}
      {loading ? (
        <div className="text-center py-12">
          <p className="text-gray-500">加载中...</p>
        </div>
      ) : videos.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <div className="flex flex-col items-center justify-center space-y-3">
            <FiVideo className="text-gray-400 text-4xl" />
            <p className="text-gray-500">暂无视频</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {videos.map((video) => (
            <div key={video.id} className="bg-gray-50 rounded-lg overflow-hidden shadow group">
              <div className="relative aspect-video">
                {video.thumbnail_url ? (
                  <img 
                    src={video.thumbnail_url} 
                    alt={video.title || '视频缩略图'}
                    className="w-full h-full object-cover" 
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                    <FiVideo className="text-gray-400 text-4xl" />
                  </div>
                )}
                <div className="absolute inset-0 bg-black opacity-0 group-hover:opacity-40 transition-opacity duration-300"></div>
              </div>
              
              <div className="p-4">
                <h4 className="font-medium text-gray-900 truncate">
                  {video.title || '无标题视频'}
                </h4>
                {video.description && (
                  <p className="text-sm text-gray-500 line-clamp-2 mt-1">{video.description}</p>
                )}
                <div className="flex justify-between mt-3">
                  <button 
                    onClick={() => openEditModal(video)}
                    className="inline-flex items-center text-xs text-blue-600 hover:text-blue-800"
                  >
                    <FiEdit2 className="mr-1" /> 编辑
                  </button>
                  <button 
                    onClick={() => openDeleteModal(video)}
                    className="inline-flex items-center text-xs text-red-600 hover:text-red-800"
                  >
                    <FiTrash2 className="mr-1" /> 删除
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      
      {/* 编辑视频弹窗 */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-medium text-gray-900 mb-4">编辑视频信息</h3>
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
              您确定要删除这个视频吗？此操作将从OSS存储中删除原视频、缩略图和压缩版本，且不可恢复。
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
                onClick={handleDeleteVideo}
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
    </div>
  );
} 