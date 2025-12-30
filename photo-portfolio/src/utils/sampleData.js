// 处理图片URL的工具函数，保持与应用其他部分的缓存策略一致
const processImageUrl = (url) => {
  // 判断是否为开发环境
  const isDev = process.env.NODE_ENV === 'development';
  
  if (!url) return url;
  
  // 仅在开发环境添加时间戳，生产环境保持原URL以利用缓存
  if (isDev) {
    const separator = url.includes('?') ? '&' : '?';
    // 对于示例数据，使用固定时间戳防止频繁变化
    return `${url}${separator}_t=dev`;
  }
  
  return url;
};

// 精选作品示例数据
export const featuredPhotos = [
  {
    id: 1,
    src: processImageUrl(''),
    thumbnail: processImageUrl(''),
    title: '城市夜色',
    description: '灯火阑珊的城市夜景',
    make: '尼康',
    model: 'Z9',
    aperture: 'f/2.8',
    shutterSpeed: '1/60',
    iso: '400',
    year: '2023',
    category: 'cityscape',
  },
  {
    id: 2,
    src: processImageUrl(''),
    thumbnail: processImageUrl(''),
    title: '森林晨曦',
    description: '清晨的森林，阳光透过树梢',
    make: '佳能',
    model: '5D Mark IV',
    aperture: 'f/4',
    shutterSpeed: '1/125',
    iso: '200',
    year: '2022',
    category: 'nature',
  },
  {
    id: 3,
    src: processImageUrl(''),
    thumbnail: processImageUrl(''),
    title: '城市街头',
    description: '雨后的街头倒影',
    make: '索尼',
    model: 'A7R IV',
    aperture: 'f/2',
    shutterSpeed: '1/80',
    iso: '320',
    year: '2021',
    category: 'cityscape',
  },
  {
    id: 4,
    src: processImageUrl(''),
    thumbnail: processImageUrl(''),
    title: '人物肖像',
    description: '自然光下的人物特写',
    make: '富士',
    model: 'X-T4',
    aperture: 'f/1.4',
    shutterSpeed: '1/200',
    iso: '100',
    year: '2023',
    category: 'people',
  },
  {
    id: 5,
    src: processImageUrl(''),
    thumbnail: processImageUrl(''),
    title: '动物世界',
    description: '野外动物的瞬间',
    make: '佳能',
    model: 'R5',
    aperture: 'f/5.6',
    shutterSpeed: '1/500',
    iso: '800',
    year: '2022',
    category: 'animals',
  },
  {
    id: 6,
    src: processImageUrl(''),
    thumbnail: processImageUrl(''),
    title: '自然风光',
    description: '山川与湖泊的壮丽',
    make: '尼康',
    model: 'D850',
    aperture: 'f/8',
    shutterSpeed: '1/250',
    iso: '100',
    year: '2021',
    category: 'nature',
  },
  {
    id: 7,
    src: processImageUrl(''),
    thumbnail: processImageUrl(''),
    title: '城市建筑',
    description: '现代建筑的线条美',
    make: '索尼',
    model: 'A7 III',
    aperture: 'f/2.8',
    shutterSpeed: '1/100',
    iso: '200',
    year: '2020',
    category: 'cityscape',
  },
  {
    id: 8,
    src: processImageUrl(''),
    thumbnail: processImageUrl(''),
    title: '人物微笑',
    description: '温暖的笑容',
    make: '富士',
    model: 'X-T3',
    aperture: 'f/2',
    shutterSpeed: '1/160',
    iso: '400',
    year: '2022',
    category: 'people',
  },
]

// 分类照片数据
const allPhotos = [
  ...featuredPhotos,
  {
    id: 1001,
    src: processImageUrl(''),
    thumbnail: processImageUrl(''),
    title: '随手拍示例',
    description: '生活随手拍',
    make: 'Apple',
    model: 'iPhone',
    aperture: 'f/1.8',
    shutterSpeed: '1/60',
    iso: '100',
    year: '2024',
    category: 'snap',
  },
  // 可扩展更多照片
]

export function getCategoryPhotos(category) {
  if (category === 'video') {
    // 视频分类可返回空或视频数据
    return []
  }
  return allPhotos.filter(photo => photo.category === category)
} 