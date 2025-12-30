import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminPanel from '../admin/AdminPanel';
import AdminVideoPanel from '../admin/AdminVideoPanel';
import { FiImage, FiVideo, FiLogOut } from 'react-icons/fi';

const API_URL = 'https://www.jackjiapic.xyz/api';
//const API_URL = 'http://localhost:4000/api';

export default function Admin() {
  const [activeTab, setActiveTab] = useState('photos');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [username, setUsername] = useState('');
  const navigate = useNavigate();
  
  // 检查登录状态
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch(`${API_URL}/check-auth`, {
          method: 'GET',
          credentials: 'include'
        });
        
        if (response.ok) {
          const data = await response.json();
          if (data.isAuthenticated) {
            setIsAuthenticated(true);
            setUsername(data.user?.username || '管理员');
          } else {
            // 未登录，重定向到登录页面
            navigate('/login');
          }
        } else {
          // 请求失败，重定向到登录页面
          navigate('/login');
        }
      } catch (error) {
        console.error('检查登录状态失败:', error);
        navigate('/login');
      } finally {
        setIsLoading(false);
      }
    };
    
    checkAuth();
  }, [navigate]);

  // 处理退出登录
  const handleLogout = async () => {
    try {
      await fetch(`${API_URL}/logout`, {
        method: 'POST',
        credentials: 'include'
      });
      
      // 无论结果如何，重定向到登录页面
      navigate('/login');
    } catch (error) {
      console.error('退出登录失败:', error);
    }
  };
  
  // 加载中状态
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-xl text-gray-600">加载中...</div>
      </div>
    );
  }
  
  // 如果未认证，不显示内容（应该已被重定向）
  if (!isAuthenticated) {
    return null;
  }
  
  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-gray-900 mb-2">管理后台</h2>
            <p className="text-gray-500">管理和上传您的摄影和视频作品</p>
          </div>
          
          <div className="flex items-center space-x-4">
            <span className="text-gray-600">欢迎, {username}</span>
            <button 
              onClick={handleLogout}
              className="flex items-center px-4 py-2 bg-red-50 text-red-700 rounded-md hover:bg-red-100 transition-colors"
            >
              <FiLogOut className="mr-2" /> 退出登录
            </button>
          </div>
        </div>
        
        {/* 选项卡 */}
        <div className="flex border-b border-gray-200 mb-6">
          <button
            onClick={() => setActiveTab('photos')}
            className={`flex items-center py-3 px-6 ${
              activeTab === 'photos'
                ? 'border-b-2 border-blue-500 text-blue-600 font-medium'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <FiImage className="mr-2" /> 图片管理
          </button>
          <button
            onClick={() => setActiveTab('videos')}
            className={`flex items-center py-3 px-6 ${
              activeTab === 'videos'
                ? 'border-b-2 border-blue-500 text-blue-600 font-medium'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <FiVideo className="mr-2" /> 视频管理
          </button>
        </div>
        
        {activeTab === 'photos' ? <AdminPanel /> : <AdminVideoPanel />}
      </div>
    </div>
  );
} 