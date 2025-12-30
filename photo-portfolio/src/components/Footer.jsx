import { FiHeart, FiCamera, FiGithub, FiInstagram } from 'react-icons/fi'

function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="bg-secondary py-8 mt-12">
      <div className="container mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-center">
          <div className="flex items-center mb-6 md:mb-0">
            <FiCamera className="text-2xl mr-2" />
            <span className="text-lg font-semibold">TianJQ摄影作品集</span>
          </div>
          
          <div className="flex space-x-6">
            <a 
              href="https://github.com/Jehuge" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-secondary-text hover:text-white transition-colors"
              aria-label="GitHub"
            >
              <FiGithub className="text-xl" />
            </a>
            <a 
              href="https://blog.csdn.net/m0_52280758" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-secondary-text hover:text-white transition-colors"
              aria-label="Csdn"
            >
              <FiInstagram className="text-xl" />
            </a>
          </div>
        </div>
        
        <hr className="border-accent my-6" />
        
        <div className="flex flex-col md:flex-row justify-between items-center text-sm text-secondary-text">
          <div>
            <p>&copy; {currentYear} TianJQ摄影作品集. 保留所有权利.</p>
            <p className="mt-1">
              <a 
                href="https://beian.miit.gov.cn/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="hover:text-white transition-colors"
              >
                湘ICP备2025128832号
              </a>
            </p>
          </div>
          <p className="mt-4 md:mt-0 flex items-center">
            代码版权归TianJQ所有
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer 