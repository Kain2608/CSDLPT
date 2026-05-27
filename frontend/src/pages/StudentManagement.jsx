import React, { useState, useEffect } from 'react';
import { useSite } from '../context/SiteContext';
import { getSinhVien, createSinhVien } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const StudentManagement = () => {
  const { currentSite, siteInfo } = useSite();
  const userRole = localStorage.getItem('role') || 'HS';

  // State
  const [loading, setLoading] = useState(false);
  const [students, setStudents] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    MaSV: '',
    Ho: '',
    Ten: '',
    NgaySinh: '',
    GioiTinh: 'Nam',
    Email: '',
    SoDT: ''
  });

  useEffect(() => {
    fetchStudents();
  }, [currentSite]);

  // Set default student ID prefix based on currentSite
  useEffect(() => {
    const prefix = currentSite === 'SITE2' ? 'SV002' : 'SV001';
    setFormData(prev => ({
      ...prev,
      MaSV: prefix
    }));
  }, [currentSite, isModalOpen]);

  const fetchStudents = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getSinhVien(currentSite, 100);
      setStudents(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching students:', err);
      setError(`Không thể lấy danh sách sinh viên từ CSDL cơ sở: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => {
      const updated = { ...prev, [name]: value };
      // Auto-fill email if MaSV changes
      if (name === 'MaSV') {
        updated.Email = `${value.trim().toLowerCase()}@school.edu`;
      }
      return updated;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    // Validations
    if (!formData.MaSV.trim() || !formData.Ho.trim() || !formData.Ten.trim()) {
      setError('Vui lòng điền đầy đủ các thông tin bắt buộc (Mã SV, Họ, Tên).');
      return;
    }

    const maSVUpper = formData.MaSV.toUpperCase().trim();
    if (!maSVUpper.startsWith('SV001') && !maSVUpper.startsWith('SV002')) {
      setError('Mã SV bắt buộc phải có tiền tố SV001 (Site 1) hoặc SV002 (Site 2).');
      return;
    }

    // Determine target site based on MSV prefix
    const targetSiteOfStudent = maSVUpper.startsWith('SV002') ? 'SITE2' : 'SITE1';
    if (targetSiteOfStudent !== currentSite && currentSite !== 'GLOBAL') {
      if (!window.confirm(`Bạn đang ở ${siteInfo[currentSite]?.name} nhưng nhập mã SV thuộc ${siteInfo[targetSiteOfStudent]?.name}. Giao dịch sẽ được ghi trực tiếp sang cơ sở dữ liệu ${siteInfo[targetSiteOfStudent]?.name} trong SSMS. Tiếp tục?`)) {
        return;
      }
    }

    setLoading(true);
    try {
      const payload = {
        ...formData,
        MaSV: maSVUpper,
        MaCS: targetSiteOfStudent === 'SITE1' ? 'CS01' : 'CS02'
      };
      
      const res = await createSinhVien(payload);
      if (res.success) {
        setSuccessMsg(res.message || 'Thêm sinh viên mới thành công!');
        setIsModalOpen(false);
        // Clear form
        setFormData({
          MaSV: '',
          Ho: '',
          Ten: '',
          NgaySinh: '',
          GioiTinh: 'Nam',
          Email: '',
          SoDT: ''
        });
        fetchStudents(); // Refresh list
      }
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Lỗi hệ thống khi thêm sinh viên.');
    } finally {
      setLoading(false);
    }
  };

  // Filter students based on search term
  const filteredStudents = students.filter(sv => {
    const fullName = `${sv.Ho || ''} ${sv.Ten || sv.ho_ten || ''}`.toLowerCase();
    const maSV = (sv.MaSV || sv.ma_sv || '').toLowerCase();
    return fullName.includes(searchTerm.toLowerCase()) || maSV.includes(searchTerm.toLowerCase());
  });

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-black text-gray-800 uppercase">Quản lý Sinh viên</h2>
          <p className="text-gray-500 text-xs mt-1">Danh sách sinh viên được lưu trữ tại {siteInfo[currentSite]?.name}</p>
        </div>

        {userRole === 'ADMIN' && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-red-600 hover:bg-red-700 text-white font-bold px-4 py-2 rounded-lg text-sm transition-colors shadow-sm"
          >
            ➕ Thêm Sinh Viên Mới
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded shadow-sm text-sm">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="bg-green-50 border-l-4 border-green-500 text-green-700 p-4 rounded shadow-sm text-sm">
          {successMsg}
        </div>
      )}

      {/* Search and Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col sm:flex-row justify-between gap-4">
        <div className="w-full sm:max-w-md relative">
          <input
            type="text"
            placeholder="Tìm kiếm theo mã sinh viên, họ tên..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-gray-50 border border-gray-200 rounded-lg py-2 px-4 text-sm focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
          />
        </div>
        <div className="text-xs text-gray-400 font-semibold self-center">
          Tổng cộng: {filteredStudents.length} / {students.length} sinh viên
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading && students.length === 0 ? (
          <div className="py-20"><LoadingSpinner message="Đang nạp sinh viên từ SSMS..." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-600">
              <thead className="bg-gray-50 text-gray-700 uppercase text-xs">
                <tr>
                  <th className="px-6 py-3">Mã SV</th>
                  <th className="px-6 py-3">Họ và Tên</th>
                  <th className="px-6 py-3">Ngày Sinh</th>
                  <th className="px-6 py-3">Giới Tính</th>
                  <th className="px-6 py-3">Email</th>
                  <th className="px-6 py-3">Địa điểm lưu trữ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredStudents.map((sv) => (
                  <tr key={sv.MaSV || sv.ma_sv} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-bold text-gray-800">{sv.MaSV || sv.ma_sv}</td>
                    <td className="px-6 py-4 font-semibold text-gray-700">{sv.Ho || ''} {sv.Ten || sv.ho_ten || ''}</td>
                    <td className="px-6 py-4">{sv.NgaySinh || sv.ngay_sinh || 'N/A'}</td>
                    <td className="px-6 py-4">{sv.GioiTinh || sv.gioi_tinh || 'N/A'}</td>
                    <td className="px-6 py-4 text-xs text-gray-500">{sv.Email || sv.email || `${sv.MaSV}@school.edu`}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        (sv.MaSV || sv.ma_sv || '').startsWith('SV002') 
                          ? 'bg-blue-100 text-blue-800' 
                          : 'bg-green-100 text-green-800'
                      }`}>
                        {(sv.MaSV || sv.ma_sv || '').startsWith('SV002') ? 'QLDT_CAUGIAY (SITE2)' : 'QLDT_NGOCTRUC (SITE1)'}
                      </span>
                    </td>
                  </tr>
                ))}
                {filteredStudents.length === 0 && (
                  <tr>
                    <td colSpan="6" className="px-6 py-8 text-center text-gray-400">
                      {currentSite === 'GLOBAL' 
                        ? 'Chưa kết nối đến các site chi nhánh hoặc không có dữ liệu (Hà Đông không lưu trữ trực tiếp bảng sinh viên).'
                        : 'Không có dữ liệu sinh viên phù hợp.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Student Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden border-t-4 border-red-600">
            <div className="bg-gray-50 px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h3 className="font-bold text-gray-800 uppercase text-sm">Thêm sinh viên mới</h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 text-xl font-bold"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-450 uppercase mb-2">Mã Sinh Viên (Bắt buộc)</label>
                  <input
                    type="text"
                    name="MaSV"
                    value={formData.MaSV}
                    onChange={handleInputChange}
                    placeholder="Mã SV bắt đầu bằng SV001 hoặc SV002..."
                    className="w-full border border-gray-200 rounded-lg p-2.5 text-sm focus:outline-none focus:border-red-500 font-semibold"
                    required
                  />
                  <span className="text-[10px] text-gray-450 mt-1 block">
                    SV001xxx sẽ ghi vào Site 1 (Ngọc Trục). SV002xxx sẽ ghi vào Site 2 (Cầu Giấy).
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-450 uppercase mb-2">Họ & Tên lót</label>
                  <input
                    type="text"
                    name="Ho"
                    value={formData.Ho}
                    onChange={handleInputChange}
                    placeholder="Ví dụ: Nguyễn Văn"
                    className="w-full border border-gray-200 rounded-lg p-2.5 text-sm focus:outline-none focus:border-red-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-450 uppercase mb-2">Tên</label>
                  <input
                    type="text"
                    name="Ten"
                    value={formData.Ten}
                    onChange={handleInputChange}
                    placeholder="Ví dụ: Nam"
                    className="w-full border border-gray-200 rounded-lg p-2.5 text-sm focus:outline-none focus:border-red-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-450 uppercase mb-2">Giới tính</label>
                  <select
                    name="GioiTinh"
                    value={formData.GioiTinh}
                    onChange={handleInputChange}
                    className="w-full border border-gray-200 rounded-lg p-2.5 text-sm focus:outline-none focus:border-red-500"
                  >
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-450 uppercase mb-2">Ngày sinh</label>
                  <input
                    type="date"
                    name="NgaySinh"
                    value={formData.NgaySinh}
                    onChange={handleInputChange}
                    className="w-full border border-gray-200 rounded-lg p-2.5 text-sm focus:outline-none focus:border-red-500"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-450 uppercase mb-2">Email</label>
                  <input
                    type="email"
                    name="Email"
                    value={formData.Email}
                    onChange={handleInputChange}
                    placeholder="sv@school.edu..."
                    className="w-full border border-gray-200 rounded-lg p-2.5 text-sm focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold px-4 py-2 rounded-lg text-xs"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-red-600 hover:bg-red-700 text-white font-bold px-4 py-2 rounded-lg text-xs disabled:opacity-50"
                >
                  {loading ? 'Đang thêm...' : 'Lưu lại'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentManagement;
