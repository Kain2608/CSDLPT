import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';

const Sidebar = () => {
  const navigate = useNavigate();
  const role = localStorage.getItem('role') || 'HS';
  
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('role');
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: '📊' },
    { to: '/registration', label: 'Đăng ký học phần', icon: '📝' },
    { to: '/concurrency', label: 'Mô phỏng đồng thời', icon: '⚡' },
    { to: '/distributed-queries', label: 'Truy vấn phân tán', icon: '🌐' },
    { to: '/students', label: 'Quản lý Sinh viên', icon: '👥' },
  ];

  return (
    <aside className="w-64 bg-white border-r border-gray-200 shadow-sm h-screen fixed top-16 left-0 flex flex-col justify-between z-40 transition-all">
      <div className="py-6 flex-grow overflow-y-auto">
        <div className="px-6 mb-8">
          <div className="bg-red-50 text-brand-red rounded-lg p-3 text-xs font-bold uppercase tracking-wider text-center border border-red-100 shadow-sm">
            Hệ Thống Phân Tán
          </div>
        </div>
        
        <nav className="space-y-2 px-4">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-brand-red text-white shadow-md transform scale-[1.02]'
                    : 'text-gray-600 hover:bg-red-50 hover:text-brand-red'
                }`
              }
            >
              <span className="mr-3 text-lg">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="p-5 border-t border-gray-100 bg-gray-50/50">
        <div className="flex items-center justify-between mb-4 px-2">
          <div className="flex flex-col">
            <span className="text-xs text-gray-500 font-medium">Vai trò hiện tại</span>
            <span className="text-sm font-bold text-gray-800">
              {role === 'ADMIN' ? 'Quản trị viên' : role === 'GV' ? 'Giảng viên' : 'Sinh viên'}
            </span>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full bg-white hover:bg-gray-100 text-gray-700 font-semibold py-2.5 rounded-xl border border-gray-200 shadow-sm text-sm transition-colors flex items-center justify-center group"
        >
          <span className="mr-2 group-hover:scale-110 transition-transform">🚪</span> Đăng xuất
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
