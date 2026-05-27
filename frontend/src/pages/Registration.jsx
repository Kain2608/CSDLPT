import React, { useState, useEffect } from 'react';
import { useSite } from '../context/SiteContext';
import { getLopHocPhan, registerCourse, unregisterCourse, getDangKyBySinhVien, getSinhVien } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const Registration = () => {
  const { currentSite, siteInfo } = useSite();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const userRole = localStorage.getItem('role') || 'HS';

  // State
  const [loading, setLoading] = useState(false);
  const [classes, setClasses] = useState([]);
  const [registeredList, setRegisteredList] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(userRole === 'HS' ? user.ma_sv : '');
  const [studentsList, setStudentsList] = useState([]);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Reload data when student or site changes
  useEffect(() => {
    fetchClasses();
    if (userRole === 'HS') {
      fetchRegistered(user.ma_sv);
    } else {
      fetchStudentsForSelection();
    }
  }, [currentSite]);

  useEffect(() => {
    if (selectedStudent) {
      fetchRegistered(selectedStudent);
    } else {
      setRegisteredList([]);
    }
  }, [selectedStudent]);

  const fetchClasses = async () => {
    try {
      const data = await getLopHocPhan(currentSite, 100);
      setClasses(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching class sections:', err);
      setError('Không thể lấy danh sách lớp học phần từ CSDL.');
    }
  };

  const fetchStudentsForSelection = async () => {
    try {
      const data = await getSinhVien(currentSite, 100);
      setStudentsList(Array.isArray(data) ? data : []);
      if (data.length > 0 && !selectedStudent) {
        setSelectedStudent(data[0].MaSV || data[0].ma_sv);
      }
    } catch (err) {
      console.error('Error fetching students:', err);
    }
  };

  const fetchRegistered = async (maSV) => {
    try {
      const data = await getDangKyBySinhVien(maSV);
      setRegisteredList(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching registration list:', err);
    }
  };

  const handleRegister = async (maLHP) => {
    if (!selectedStudent) {
      setError('Vui lòng chọn hoặc nhập Mã sinh viên.');
      return;
    }
    setLoading(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await registerCourse(selectedStudent, maLHP);
      if (res.success) {
        setSuccessMsg(res.message || 'Đăng ký học phần thành công!');
        fetchClasses(); // Update siso
        fetchRegistered(selectedStudent); // Update registered list
      } else {
        setError(res.message || 'Đăng ký thất bại.');
      }
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Lỗi hệ thống khi đăng ký.');
    } finally {
      setLoading(false);
    }
  };

  const handleUnregister = async (maLHP) => {
    if (!selectedStudent) return;
    if (!window.confirm('Bạn có chắc chắn muốn hủy đăng ký lớp học phần này?')) return;
    
    setLoading(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await unregisterCourse(selectedStudent, maLHP);
      if (res.success) {
        setSuccessMsg(res.message || 'Hủy đăng ký học phần thành công!');
        fetchClasses(); // Update siso
        fetchRegistered(selectedStudent); // Update registered list
      } else {
        setError(res.message || 'Hủy đăng ký thất bại.');
      }
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Lỗi hệ thống khi hủy đăng ký.');
    } finally {
      setLoading(false);
    }
  };

  const isAlreadyRegistered = (maLHP) => {
    return registeredList.some(item => (item.MaLHP || item.ma_lop_hp) === maLHP);
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h2 className="text-2xl font-black text-gray-800 uppercase">Đăng ký học phần trực tuyến</h2>
        <p className="text-gray-500 text-xs mt-1">Đăng ký môn học theo kế hoạch đào tạo cá nhân</p>
      </div>

      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded shadow-sm">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="bg-green-50 border-l-4 border-green-500 text-green-700 p-4 rounded shadow-sm">
          {successMsg}
        </div>
      )}

      {/* Target Student Selector */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h3 className="font-bold text-gray-800 text-sm mb-4">Thông tin Sinh viên thao tác</h3>
        <div className="flex flex-col sm:flex-row gap-4 items-end">
          {userRole === 'HS' ? (
            <div className="flex-1">
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Sinh viên</label>
              <div className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm font-bold text-gray-800">
                {user.ho_ten} ({selectedStudent}) - {siteInfo[currentSite]?.name}
              </div>
            </div>
          ) : (
            <div className="flex-1 min-w-[250px]">
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Chọn mã sinh viên trên {siteInfo[currentSite]?.name}</label>
              <select
                value={selectedStudent}
                onChange={(e) => setSelectedStudent(e.target.value)}
                className="w-full bg-white border border-gray-200 rounded-lg p-3 text-sm font-semibold focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
              >
                <option value="">-- Chọn sinh viên --</option>
                {studentsList.map((sv) => (
                  <option key={sv.MaSV} value={sv.MaSV}>
                    {sv.MaSV} - {sv.Ho} {sv.Ten}
                  </option>
                ))}
              </select>
            </div>
          )}

          {userRole !== 'HS' && (
            <div className="flex-1 min-w-[150px]">
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Nhập thủ công MSV</label>
              <input
                type="text"
                placeholder="Ví dụ: SV001001..."
                value={selectedStudent}
                onChange={(e) => setSelectedStudent(e.target.value.toUpperCase())}
                className="w-full bg-white border border-gray-200 rounded-lg p-3 text-sm focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 font-semibold"
              />
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Available Classes */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col justify-between">
          <div>
            <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
              <h3 className="font-bold text-gray-700 uppercase text-sm">Danh sách Lớp học phần mở đăng ký ({classes.length})</h3>
            </div>
            
            <div className="overflow-x-auto max-h-[600px]">
              <table className="w-full text-left text-sm text-gray-600">
                <thead className="bg-gray-150 text-gray-700 uppercase text-xs sticky top-0">
                  <tr>
                    <th className="px-4 py-3">Mã Lớp HP</th>
                    <th className="px-4 py-3">Tên Môn</th>
                    <th className="px-4 py-3">TC</th>
                    <th className="px-4 py-3 text-center">Sĩ số</th>
                    <th className="px-4 py-3 text-center">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {classes.map((cls) => {
                    const isReg = isAlreadyRegistered(cls.MaLHP);
                    const isFull = (cls.SiSoHienTai || 0) >= (cls.SiSoToiDa || 40);
                    return (
                      <tr key={cls.MaLHP} className="hover:bg-gray-50">
                        <td className="px-4 py-4 font-bold text-gray-800">{cls.MaLHP}</td>
                        <td className="px-4 py-4">
                          <p className="font-semibold text-gray-700">{cls.TenHP}</p>
                          <p className="text-xs text-gray-400 mt-0.5">Giảng viên: {cls.TenGV || cls.MaGV}</p>
                        </td>
                        <td className="px-4 py-4 font-semibold">{cls.SoTC}</td>
                        <td className="px-4 py-4 text-center">
                          <span className={`px-2.5 py-1 rounded text-xs font-bold ${
                            isFull ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                          }`}>
                            {cls.SiSoHienTai || 0}/{cls.SiSoToiDa || 40}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-center">
                          {isReg ? (
                            <button
                              onClick={() => handleUnregister(cls.MaLHP)}
                              disabled={loading}
                              className="bg-gray-100 hover:bg-red-50 text-red-600 border border-red-200 text-xs px-3 py-1.5 rounded font-bold transition-all disabled:opacity-50"
                            >
                              Hủy đăng ký
                            </button>
                          ) : (
                            <button
                              onClick={() => handleRegister(cls.MaLHP)}
                              disabled={loading || isFull}
                              className={`text-xs px-3 py-1.5 rounded font-bold transition-all disabled:opacity-50 ${
                                isFull 
                                  ? 'bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed'
                                  : 'bg-red-600 hover:bg-red-700 text-white shadow-sm'
                              }`}
                            >
                              {isFull ? 'Hết chỗ' : 'Đăng ký'}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {classes.length === 0 && (
                    <tr>
                      <td colSpan="5" className="px-4 py-8 text-center text-gray-400">Không tìm thấy lớp học phần nào khả dụng.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Selected Student's Registrations */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col justify-between">
          <div>
            <div className="bg-red-50 px-6 py-4 border-b border-red-100">
              <h3 className="font-bold text-red-800 uppercase text-sm">Kết quả Đăng ký ({registeredList.length})</h3>
            </div>

            <div className="p-4 space-y-4 max-h-[600px] overflow-y-auto">
              {registeredList.map((reg) => (
                <div key={reg.MaDK || reg.MaLHP} className="border border-gray-200 rounded-lg p-4 space-y-3 relative hover:border-red-300 transition-colors">
                  <div>
                    <span className="bg-red-100 text-red-800 text-[10px] font-bold px-2 py-0.5 rounded uppercase">
                      Lớp: {reg.MaLHP || reg.ma_lop_hp}
                    </span>
                    <h4 className="font-bold text-gray-800 text-sm mt-1">{reg.TenHP || reg.ten_hp}</h4>
                    <p className="text-xs text-gray-400 mt-1">Số tín chỉ: {reg.SoTC || reg.so_tin_chi}</p>
                  </div>
                  
                  <div className="flex justify-between items-center text-xs text-gray-500 pt-2 border-t border-gray-100">
                    <span>Thời gian: {reg.NgayDK ? new Date(reg.NgayDK).toLocaleDateString('vi-VN') : 'Vừa xong'}</span>
                    <button
                      onClick={() => handleUnregister(reg.MaLHP || reg.ma_lop_hp)}
                      disabled={loading}
                      className="text-red-600 hover:text-red-800 font-bold transition-colors"
                    >
                      Hủy bỏ 🗑️
                    </button>
                  </div>
                </div>
              ))}

              {registeredList.length === 0 && (
                <div className="text-center py-12 text-gray-400 text-sm">
                  Chưa có lớp học phần nào được đăng ký.
                </div>
              )}
            </div>
          </div>

          <div className="bg-gray-50 p-4 border-t border-gray-100 text-center">
            <span className="text-xs text-gray-500 font-bold">
              Tổng số tín chỉ: {registeredList.reduce((sum, item) => sum + (item.SoTC || item.so_tin_chi || 0), 0)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Registration;
