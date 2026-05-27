import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';

const Register = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    role: 'HS',
    ho_ten: '',
    email: '',
    ma_co_so: 'CS01'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => {
      const updated = { ...prev, [name]: value };
      // Auto-fill email if username changes
      if (name === 'username') {
        updated.email = `${value.trim().toLowerCase()}@school.edu`;
      }
      return updated;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    if (!formData.username.trim() || !formData.password.trim() || !formData.ho_ten.trim()) {
      setError('Vui lòng điền đầy đủ thông tin bắt buộc.');
      setLoading(false);
      return;
    }

    try {
      const payload = {
        username: formData.username.trim().toUpperCase(),
        password: formData.password,
        role: formData.role,
        ho_ten: formData.ho_ten.trim(),
        email: formData.email.trim(),
        ma_co_so: formData.ma_co_so,
        ma_sv: formData.role === 'HS' ? formData.username.trim().toUpperCase() : null,
        ma_gv: formData.role === 'GV' ? formData.username.trim().toUpperCase() : null
      };

      const response = await api.post('/api/auth/register', payload);
      
      if (response.data.success) {
        setSuccess('Đăng ký tài khoản thành công! Đang chuyển hướng về trang đăng nhập...');
        setTimeout(() => {
          navigate('/login');
        }, 2000);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Đăng ký thất bại. Tên đăng nhập có thể đã tồn tại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-md bg-white rounded shadow-lg border-t-4 border-red-600 p-8">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-gray-800 uppercase">Hệ Thống Đào Tạo</h1>
          <p className="text-gray-500 text-sm mt-1">Đăng ký tài khoản người dùng mới</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-3 mb-6 rounded text-sm text-center border border-red-200">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 text-green-700 p-3 mb-6 rounded text-sm text-center border border-green-200">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Mã tài khoản / Tên đăng nhập (MSV / MGV)
            </label>
            <input
              type="text"
              name="username"
              value={formData.username}
              onChange={handleChange}
              placeholder="Nhập MSV (ví dụ: SV001009) hoặc MGV..."
              className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:border-red-500 font-semibold"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Mật khẩu
            </label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Nhập mật khẩu..."
              className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:border-red-500"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Vai trò
              </label>
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:border-red-500"
              >
                <option value="HS">Sinh viên</option>
                <option value="GV">Giảng viên</option>
                <option value="ADMIN">Quản trị viên</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Cơ sở trực thuộc
              </label>
              <select
                name="ma_co_so"
                value={formData.ma_co_so}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:border-red-500"
              >
                <option value="CS01">Cơ sở Ngọc Trục (CS1)</option>
                <option value="CS02">Cơ sở Cầu Giấy (CS2)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Họ và tên
            </label>
            <input
              type="text"
              name="ho_ten"
              value={formData.ho_ten}
              onChange={handleChange}
              placeholder="Ví dụ: Nguyễn Văn A..."
              className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:border-red-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Ví dụ: sv@school.edu..."
              className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:border-red-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-red-600 text-white font-semibold py-2.5 rounded hover:bg-red-700 transition-colors flex justify-center items-center text-sm disabled:opacity-70"
          >
            {loading ? 'Đang xử lý...' : 'Đăng ký tài khoản'}
          </button>
        </form>

        <div className="mt-4 text-center">
          <Link to="/login" className="text-xs text-red-600 hover:underline font-semibold">
            Đã có tài khoản? Đăng nhập ngay
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
