import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const Login = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    username: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (!formData.username.trim()) {
      setError('Vui lòng nhập tài khoản.');
      setLoading(false);
      return;
    }

    try {
      const payload = {
        username: formData.username.trim(),
        password: '',
        role: formData.username.toUpperCase().startsWith('GV') ? 'GV' : 'HS'
      };

      const response = await api.post('/api/auth/login', payload);
      
      if (response.data.success) {
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.user));
        localStorage.setItem('role', response.data.user.role);
        
        switch (response.data.user.role) {
          case 'ADMIN':
            navigate('/admin');
            break;
          case 'GV':
            navigate('/teacher');
            break;
          case 'HS':
          default:
            navigate('/student');
            break;
        }
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Không tìm thấy tài khoản hợp lệ.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-200 p-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow-2xl overflow-hidden border border-gray-100">
        <div className="bg-brand-red p-8 text-center relative overflow-hidden">
          <div className="absolute top-[-50px] right-[-50px] w-32 h-32 bg-white opacity-10 rounded-full blur-2xl"></div>
          <div className="absolute bottom-[-30px] left-[-30px] w-24 h-24 bg-brand-red-dark opacity-40 rounded-full blur-xl"></div>
          <div className="relative z-10">
            <h1 className="text-2xl font-bold text-white uppercase tracking-wider drop-shadow-md">Cổng Quản Lý Đào Tạo</h1>
            <p className="text-red-100 text-sm mt-2 font-medium">Hệ Thống Đăng Ký Học Phần</p>
          </div>
        </div>

        <div className="p-8">
          {error && (
            <div className="bg-red-50 text-brand-red p-3 mb-6 rounded-lg text-sm text-center border border-red-200 shadow-sm animate-pulse">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="username" className="block text-sm font-semibold text-gray-700 mb-2">
                Tên đăng nhập
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <span className="text-gray-400">👤</span>
                </div>
                <input
                  id="username"
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  placeholder="Nhập mã sinh viên / giảng viên..."
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-brand-red focus:ring-2 focus:ring-brand-red-light focus:bg-white transition-all"
                  required
                  autoFocus
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-brand-red hover:bg-brand-red-dark text-white font-bold py-3.5 rounded-lg shadow-md hover:shadow-lg transition-all transform hover:-translate-y-0.5 flex justify-center items-center disabled:opacity-70 disabled:hover:translate-y-0 disabled:hover:shadow-md"
            >
              {loading ? (
                <span className="flex items-center">
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Đang xử lý...
                </span>
              ) : 'Đăng Nhập'}
            </button>
          </form>
          
          <div className="mt-8 text-center">
            <p className="text-xs text-gray-400">&copy; 2026 Hệ Thống Quản Lý Đào Tạo. All rights reserved.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
