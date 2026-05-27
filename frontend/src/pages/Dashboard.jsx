import React, { useEffect, useState } from 'react';
import { getStudentsPerSite, healthCheck } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const Dashboard = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState([]);
  const [dbStatus, setDbStatus] = useState({
    GLOBAL: { name: 'QLDT_HADONG (GLOBAL)', status: 'checking', type: 'Trung tâm' },
    SITE1: { name: 'QLDT_NGOCTRUC (SITE1)', status: 'checking', type: 'Phân mảnh 1' },
    SITE2: { name: 'QLDT_CAUGIAY (SITE2)', status: 'checking', type: 'Phân mảnh 2' }
  });
  const [error, setError] = useState('');
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError('');
    try {
      // 1. Fetch distributed students stats
      const studentStats = await getStudentsPerSite();
      setStats(studentStats);

      // 2. Health check connection
      await healthCheck();
      
      // Update statuses to online if successful
      setDbStatus(prev => ({
        GLOBAL: { ...prev.GLOBAL, status: 'online' },
        SITE1: { ...prev.SITE1, status: 'online' },
        SITE2: { ...prev.SITE2, status: 'online' }
      }));
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError('Một số kết nối cơ sở dữ liệu có thể đang ngoại tuyến hoặc cấu hình SSMS chưa hoàn tất.');
      setDbStatus(prev => ({
        GLOBAL: { ...prev.GLOBAL, status: 'offline' },
        SITE1: { ...prev.SITE1, status: 'offline' },
        SITE2: { ...prev.SITE2, status: 'offline' }
      }));
    } finally {
      setLoading(false);
    }
  };

  const totalStudents = stats.reduce((sum, item) => sum + (item.TongSoSV || 0), 0);

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-red-800 to-red-600 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="relative z-10">
          <span className="bg-red-500/30 text-red-100 text-xs px-3 py-1.5 rounded-full font-bold uppercase tracking-wider">
            Hệ thống Quản lý Đăng ký Học phần
          </span>
          <h2 className="text-3xl font-extrabold mt-4">Chào mừng trở lại, {user.ho_ten || 'Người dùng'}!</h2>
          <p className="text-red-100/90 text-sm mt-2 max-w-xl">
            Hệ thống đào tạo phân tán đang hoạt động trực tiếp với SQL Server SSMS qua 3 cơ sở chính. 
            Dữ liệu sinh viên được phân mảnh ngang giữa các site chi nhánh.
          </p>
        </div>
        <div className="absolute right-0 bottom-0 opacity-10 text-9xl font-black select-none pointer-events-none transform translate-y-6 translate-x-6">
          PTIT
        </div>
      </div>

      {error && (
        <div className="bg-yellow-50 border-l-4 border-yellow-500 text-yellow-800 p-4 rounded shadow-sm text-sm">
          💡 <strong>Chú ý:</strong> {error} Vui lòng kiểm tra cấu hình kết nối SQL Server tại file <code className="bg-yellow-100 px-1 rounded">backend/app/config.py</code>.
        </div>
      )}

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Tổng số sinh viên toàn hệ thống</p>
              <h3 className="text-3xl font-black text-red-700 mt-2">{loading ? '...' : totalStudents}</h3>
            </div>
            <div className="text-4xl p-3 bg-red-50 rounded-xl text-red-600">👥</div>
          </div>
          <div className="mt-4 pt-4 border-t border-gray-100 text-xs text-gray-500 flex justify-between">
            <span>Truy vấn phân tán chéo site</span>
            <span className="text-green-600 font-bold">Hoạt động</span>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Số cơ sở kết nối</p>
              <h3 className="text-3xl font-black text-red-700 mt-2">3</h3>
            </div>
            <div className="text-4xl p-3 bg-red-50 rounded-xl text-red-600">🏢</div>
          </div>
          <div className="mt-4 pt-4 border-t border-gray-100 text-xs text-gray-500 flex justify-between">
            <span>Hà Đông, Ngọc Trục, Cầu Giấy</span>
            <span className="text-red-600 font-bold">SSMS</span>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Trạng thái đồng bộ</p>
              <h3 className="text-3xl font-black text-green-600 mt-2">Đồng bộ</h3>
            </div>
            <div className="text-4xl p-3 bg-green-50 rounded-xl text-green-600">🔄</div>
          </div>
          <div className="mt-4 pt-4 border-t border-gray-100 text-xs text-gray-500 flex justify-between">
            <span>Replication / Linked Server</span>
            <span className="text-green-600 font-bold">Sẵn sàng</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* SQL Server SSMS Database Topology */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-800 mb-2">Sơ đồ Kiến trúc Phân tán CSDL</h3>
            <p className="text-gray-500 text-xs mb-6">Mô hình phân mảnh ngang của hệ thống quản lý đào tạo</p>
            
            {/* Database Nodes Visualized with pure Tailwind CSS */}
            <div className="space-y-6 relative">
              {/* Vertical line connecting nodes */}
              <div className="absolute left-[33px] top-6 bottom-6 w-0.5 bg-dashed bg-gray-200"></div>

              {/* Node 1: GLOBAL */}
              <div className="flex items-center space-x-4 relative z-10">
                <div className={`w-16 h-16 rounded-full flex flex-col items-center justify-center border-2 font-bold text-xs shadow-md ${
                  dbStatus.GLOBAL.status === 'online' ? 'bg-red-50 border-red-500 text-red-700' : 'bg-gray-150 border-gray-400 text-gray-600'
                }`}>
                  <span>GLOBAL</span>
                  <span className="text-[9px] opacity-75">Hà Đông</span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-gray-800">{dbStatus.GLOBAL.name}</h4>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      dbStatus.GLOBAL.status === 'online' ? 'bg-green-150 text-green-800' : 'bg-red-150 text-red-800'
                    }`}>
                      {dbStatus.GLOBAL.status === 'online' ? 'Trực tuyến' : 'Ngoại tuyến'}
                    </span>
                  </div>
                  <p className="text-gray-400 text-xs mt-1">Database Trung tâm lưu trữ danh mục chung (Môn học, Học phần). Không chứa bảng Sinh viên.</p>
                </div>
              </div>

              {/* Node 2: SITE1 */}
              <div className="flex items-center space-x-4 relative z-10">
                <div className={`w-16 h-16 rounded-full flex flex-col items-center justify-center border-2 font-bold text-xs shadow-md ${
                  dbStatus.SITE1.status === 'online' ? 'bg-green-50 border-green-500 text-green-700' : 'bg-gray-150 border-gray-400 text-gray-600'
                }`}>
                  <span>SITE 1</span>
                  <span className="text-[9px] opacity-75">Ngọc Trục</span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-gray-800">{dbStatus.SITE1.name}</h4>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      dbStatus.SITE1.status === 'online' ? 'bg-green-150 text-green-800' : 'bg-red-150 text-red-800'
                    }`}>
                      {dbStatus.SITE1.status === 'online' ? 'Trực tuyến' : 'Ngoại tuyến'}
                    </span>
                  </div>
                  <p className="text-gray-400 text-xs mt-1">Lưu trữ Sinh viên, Lớp học phần, Đăng ký thuộc Cơ sở Ngọc Trục.</p>
                </div>
              </div>

              {/* Node 3: SITE2 */}
              <div className="flex items-center space-x-4 relative z-10">
                <div className={`w-16 h-16 rounded-full flex flex-col items-center justify-center border-2 font-bold text-xs shadow-md ${
                  dbStatus.SITE2.status === 'online' ? 'bg-blue-50 border-blue-500 text-blue-700' : 'bg-gray-150 border-gray-400 text-gray-600'
                }`}>
                  <span>SITE 2</span>
                  <span className="text-[9px] opacity-75">Cầu Giấy</span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-gray-800">{dbStatus.SITE2.name}</h4>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      dbStatus.SITE2.status === 'online' ? 'bg-green-150 text-green-800' : 'bg-red-150 text-red-800'
                    }`}>
                      {dbStatus.SITE2.status === 'online' ? 'Trực tuyến' : 'Ngoại tuyến'}
                    </span>
                  </div>
                  <p className="text-gray-400 text-xs mt-1">Lưu trữ Sinh viên, Lớp học phần, Đăng ký thuộc Cơ sở Cầu Giấy.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Database Stats Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-2">Thống kê Sinh Viên theo từng Cơ sở</h3>
          <p className="text-gray-500 text-xs mb-4">Dữ liệu tổng hợp từ các site phân mảnh ngang</p>

          {loading ? (
            <div className="py-12"><LoadingSpinner message="Đang nạp số liệu..." /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-600">
                <thead className="bg-gray-50 text-gray-700 uppercase text-xs">
                  <tr>
                    <th className="px-4 py-3">Tên Cơ sở</th>
                    <th className="px-4 py-3 text-center">Số SV (SITE1)</th>
                    <th className="px-4 py-3 text-center">Số SV (SITE2)</th>
                    <th className="px-4 py-3 text-center font-bold">Tổng Cộng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {stats.map((row) => (
                    <tr key={row.MaCS} className="hover:bg-gray-50">
                      <td className="px-4 py-4 font-bold text-gray-800">{row.TenCS}</td>
                      <td className="px-4 py-4 text-center">{row.SoSV_Site1}</td>
                      <td className="px-4 py-4 text-center">{row.SoSV_Site2}</td>
                      <td className="px-4 py-4 text-center font-bold text-red-600">{row.TongSoSV}</td>
                    </tr>
                  ))}
                  {stats.length === 0 && (
                    <tr>
                      <td colSpan="4" className="px-4 py-8 text-center text-gray-400">Không tìm thấy thông tin thống kê thực tế.</td>
                    </tr>
                  )}
                </tbody>
              </table>
              <div className="bg-red-50 p-4 rounded-xl border border-red-100 text-xs text-red-800 mt-6 space-y-1">
                <p className="font-bold">⚠️ Lưu ý phân mảnh ngang:</p>
                <p>Do CSDL được phân mảnh ngang, bảng <code className="bg-red-100 px-1 rounded text-red-900">sinh_vien</code> được lưu trữ vật lý tại <code className="font-bold">QLDT_NGOCTRUC</code> và <code className="font-bold">QLDT_CAUGIAY</code>. Khi truy cập từ Hà Đông (GLOBAL), ta dùng cơ chế truy vấn phân tán hoặc Linked Server để lấy thông tin này.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
