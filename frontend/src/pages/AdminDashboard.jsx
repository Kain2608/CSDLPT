import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSite } from '../context/SiteContext';
import { getSinhVien, getLopHocPhan } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { currentSite, changeSite, siteInfo } = useSite();
  const [loading, setLoading] = useState(false);
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchData();
  }, [currentSite]);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    setStudents([]);
    setClasses([]);
    
    try {
      const [studentsData, classesData] = await Promise.all([
        getSinhVien(currentSite, 100),
        getLopHocPhan(currentSite, 100)
      ]);
      setStudents(Array.isArray(studentsData) ? studentsData : []);
      setClasses(Array.isArray(classesData) ? classesData : []);
    } catch (err) {
      console.error('Error fetching admin data:', err);
      const errMsg = err.response?.data?.detail || err.message || 'Lỗi kết nối CSDL trong SSMS';
      setError(`Không thể tải dữ liệu từ CSDL (${siteInfo[currentSite]?.db}): ${errMsg}`);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('role');
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-red-700 text-white shadow-md py-4 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          <div>
            <h1 className="text-xl font-bold uppercase tracking-wider">Hệ Thống Đào Tạo - Admin</h1>
            <p className="text-red-100 text-xs mt-0.5">Trang điều phối dữ liệu các cơ sở trong SSMS</p>
          </div>
          
          <div className="flex items-center space-x-4">
            {/* Site Switcher */}
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-red-100">Chọn cơ sở:</span>
              <select
                value={currentSite}
                onChange={(e) => changeSite(e.target.value)}
                className="bg-white text-gray-800 px-3 py-1.5 rounded font-semibold text-sm border border-red-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="GLOBAL">Cơ sở Hà Đông (GLOBAL)</option>
                <option value="SITE1">Cơ sở Ngọc Trục (SITE1)</option>
                <option value="SITE2">Cơ sở Cầu Giấy (SITE2)</option>
              </select>
            </div>

            <button
              onClick={handleLogout}
              className="bg-red-800 hover:bg-red-900 text-white px-4 py-1.5 rounded text-sm font-semibold transition-colors shadow-sm"
            >
              Đăng xuất
            </button>
          </div>
        </div>
      </header>

      <div className="flex-grow max-w-7xl w-full mx-auto p-6 flex flex-col md:flex-row gap-6">
        {/* Main Content Area */}
        <div className="flex-1 space-y-6">
          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded shadow-sm">
              <p className="font-semibold text-red-800">Lỗi kết nối CSDL (SSMS)</p>
              <p className="text-sm mt-1">{error}</p>
              <div className="mt-3 text-xs text-red-600 bg-red-100/50 p-2 rounded">
                💡 <strong>Gợi ý:</strong> Hãy chắc chắn bạn đã:
                <ul className="list-disc list-inside mt-1 space-y-0.5">
                  <li>Khởi động dịch vụ SQL Server trong máy.</li>
                  <li>Tạo các database tương ứng trong SSMS (QLDT_HADONG, QLDT_SITE1, QLDT_SITE2).</li>
                  <li>Chạy đầy đủ các SQL Script trong thư mục <code className="bg-red-100 px-1 rounded">sql/scripts/</code>.</li>
                  <li>Đối với Hà Đông (GLOBAL/QLDT_HADONG): Theo thiết kế phân mảnh ngang, database trung tâm không chứa bảng <code className="bg-red-100 px-1 rounded">sinh_vien</code> cục bộ.</li>
                </ul>
              </div>
            </div>
          )}

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 flex items-center justify-between">
              <div>
                <h3 className="text-gray-500 text-sm font-semibold uppercase tracking-wider">Tổng số sinh viên</h3>
                <p className="text-3xl font-extrabold text-red-700 mt-2">{loading ? '...' : students.length}</p>
                <p className="text-xs text-gray-400 mt-1">Kết nối đến DB: <strong>{siteInfo[currentSite]?.db}</strong></p>
              </div>
              <div className="text-4xl text-red-200">👥</div>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 flex items-center justify-between">
              <div>
                <h3 className="text-gray-500 text-sm font-semibold uppercase tracking-wider">Tổng lớp học phần</h3>
                <p className="text-3xl font-extrabold text-red-700 mt-2">{loading ? '...' : classes.length}</p>
                <p className="text-xs text-gray-400 mt-1">Kết nối đến DB: <strong>{siteInfo[currentSite]?.db}</strong></p>
              </div>
              <div className="text-4xl text-red-200">📚</div>
            </div>
          </div>

          {loading ? (
            <div className="py-12"><LoadingSpinner message="Đang tải dữ liệu thực tế từ SSMS..." /></div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {/* Students Table */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="bg-gray-50 px-6 py-4 border-b border-gray-200 flex justify-between items-center">
                  <h3 className="font-bold text-gray-700 uppercase text-sm">Danh sách Sinh Viên ({students.length})</h3>
                </div>
                <div className="overflow-x-auto max-h-[400px]">
                  <table className="w-full text-left text-sm text-gray-600">
                    <thead className="bg-gray-100 text-gray-700 uppercase text-xs sticky top-0">
                      <tr>
                        <th className="px-6 py-3">Mã SV</th>
                        <th className="px-6 py-3">Họ Tên</th>
                        <th className="px-6 py-3">Giới Tính</th>
                        <th className="px-6 py-3">Email</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {students.length > 0 ? (
                        students.map((sv) => (
                          <tr key={sv.MaSV} className="hover:bg-gray-50">
                            <td className="px-6 py-4 font-semibold text-gray-800">{sv.MaSV}</td>
                            <td className="px-6 py-4">{sv.Ho || ''} {sv.Ten || sv.ho_ten || ''}</td>
                            <td className="px-6 py-4">{sv.GioiTinh || sv.gioi_tinh || ''}</td>
                            <td className="px-6 py-4 text-xs text-gray-500">{sv.Email || sv.email || 'N/A'}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="4" className="px-6 py-8 text-center text-gray-400">Không có dữ liệu sinh viên</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Classes Table */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="bg-gray-50 px-6 py-4 border-b border-gray-200 flex justify-between items-center">
                  <h3 className="font-bold text-gray-700 uppercase text-sm">Danh sách Lớp học phần ({classes.length})</h3>
                </div>
                <div className="overflow-x-auto max-h-[400px]">
                  <table className="w-full text-left text-sm text-gray-600">
                    <thead className="bg-gray-100 text-gray-700 uppercase text-xs sticky top-0">
                      <tr>
                        <th className="px-6 py-3">Mã Lớp HP</th>
                        <th className="px-6 py-3">Tên Môn</th>
                        <th className="px-6 py-3">Giảng Viên</th>
                        <th className="px-6 py-3">Sĩ Số</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {classes.length > 0 ? (
                        classes.map((cls) => (
                          <tr key={cls.MaLHP} className="hover:bg-gray-50">
                            <td className="px-6 py-4 font-semibold text-gray-800">{cls.MaLHP}</td>
                            <td className="px-6 py-4">{cls.TenHP || cls.ten_hp || ''}</td>
                            <td className="px-6 py-4">{cls.TenGV || cls.ten_gv || cls.MaGV || cls.ma_gv || ''}</td>
                            <td className="px-6 py-4">
                              <span className={`px-2 py-1 rounded text-xs font-semibold ${
                                cls.SiSoHienTai >= cls.SiSoToiDa ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                              }`}>
                                {cls.SiSoHienTai || cls.so_luong_da_dang_ky || 0}/{cls.SiSoToiDa || cls.si_so_toi_da || 40}
                              </span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="4" className="px-6 py-8 text-center text-gray-400">Không có dữ liệu lớp học phần</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
