import React from 'react';
import { useSite } from '../context/SiteContext';
import { useNavigate } from 'react-router-dom';

const Header = () => {
  const { currentSite, changeSite, siteInfo } = useSite();
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('role');
    navigate('/login');
  };

  return (
    <header className="bg-brand-red text-white shadow-lg fixed top-0 left-0 right-0 z-50 h-16 flex items-center px-8 transition-all duration-300">
      <div className="w-full flex items-center justify-between">
        <div className="flex flex-col">
          <h1 className="text-xl font-bold tracking-wide uppercase shadow-sm">Cổng Quản Lý Đào Tạo</h1>
          <p className="text-brand-red-light text-xs font-medium tracking-wider">Hệ Thống Phân Tán</p>
        </div>
        
        <div className="flex items-center space-x-6">
          <div className="flex items-center space-x-3 bg-brand-red-dark px-4 py-2 rounded-lg shadow-inner">
            <span className="text-xs text-red-100 font-medium">Cơ sở dữ liệu:</span>
            <select
              value={currentSite}
              onChange={(e) => changeSite(e.target.value)}
              className="bg-white text-gray-800 text-sm px-3 py-1.5 rounded font-semibold border-none focus:ring-2 focus:ring-brand-red-light cursor-pointer shadow-sm"
            >
              <option value="GLOBAL">Cơ sở Hà Đông (GLOBAL)</option>
              <option value="SITE1">Cơ sở Ngọc Trục (SITE1)</option>
              <option value="SITE2">Cơ sở Cầu Giấy (SITE2)</option>
            </select>
          </div>
          
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
            <div className="font-semibold text-sm tracking-wide">
              {siteInfo[currentSite]?.name}
            </div>
          </div>

          {/* Nút Đăng Xuất */}
          <div className="border-l border-brand-red-light pl-6 ml-2">
            <button
              onClick={handleLogout}
              className="flex items-center space-x-2 bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg font-medium transition-colors text-sm"
              title="Đăng xuất khỏi hệ thống"
            >
              <span className="text-lg">🚪</span>
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
