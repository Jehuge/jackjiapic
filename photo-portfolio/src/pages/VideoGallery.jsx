import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiPlay } from 'react-icons/fi';

const API_URL = 'https://www.jackjiapic.xyz/api/videos';
//const API_URL = 'http://localhost:4000/api/videos';

const VideoGallery = () => {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  
  const loadVideos = async (pageNum = 1, append = false) => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}?page=${pageNum}&pageSize=12`);
      const data = await res.json();
      
      if (!Array.isArray(data)) {
        console.error('API返回的不是数组:', data);
        setVideos(append ? videos : []);
        setLoading(false);
        return;
      }
      
      setVideos(append ? [...videos, ...data] : data);
      setHasMore(data.length === 12);
      setLoading(false);
    } catch (err) {
      console.error('加载视频失败:', err);
      setLoading(false);
    }
  };
  
  // 初始加载
  useEffect(() => {
    loadVideos();
  }, []);
  
  const loadMoreVideos = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    loadVideos(nextPage, true);
  };
  
  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-3xl font-bold mb-8 text-center">视频库</h1>
          
          {loading && videos.length === 0 ? (
            <div className="flex justify-center items-center h-64">
              <p className="text-xl text-secondary-text">加载中...</p>
            </div>
          ) : videos.length === 0 ? (
            <div className="flex justify-center items-center h-64">
              <p className="text-xl text-secondary-text">暂无视频</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {videos.map(video => (
                  <VideoCard key={video.id} video={video} />
                ))}
              </div>
              
              {loading && videos.length > 0 && (
                <div className="mt-8 flex justify-center">
                  <p className="text-secondary-text">加载更多视频...</p>
                </div>
              )}
              
              {!loading && hasMore && (
                <div className="mt-8 flex justify-center">
                  <button
                    onClick={loadMoreVideos}
                    className="btn btn-secondary"
                  >
                    加载更多
                  </button>
                </div>
              )}
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
};

const VideoCard = ({ video }) => {
  return (
    <motion.div
      whileHover={{ y: -5 }}
      className="bg-secondary rounded-lg overflow-hidden shadow-lg"
    >
      <Link to={`/video/${video.id}`} className="block relative group">
        <div className="aspect-video bg-black relative overflow-hidden">
          {video.thumbnail_url ? (
            <img 
              src={video.thumbnail_url} 
              alt={video.title || '视频缩略图'} 
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-primary-dark to-accent/30 flex items-center justify-center">
              <FiPlay size={48} className="opacity-50" />
            </div>
          )}
          
          <div className="absolute inset-0 bg-black bg-opacity-30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <div className="w-16 h-16 rounded-full bg-white bg-opacity-30 flex items-center justify-center">
              <FiPlay size={32} className="text-white" />
            </div>
          </div>
        </div>
        
        <div className="p-4">
          <h3 className="text-lg font-semibold mb-1 truncate">
            {video.title || '无标题'}
          </h3>
          {video.description && (
            <p className="text-secondary-text text-sm line-clamp-2">
              {video.description}
            </p>
          )}
        </div>
      </Link>
    </motion.div>
  );
};

export default VideoGallery; 