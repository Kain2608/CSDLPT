import React, { useState, useEffect } from 'react';
import { 
  getStudentsPerSite, 
  getMostPopularCourse, 
  getCrossSiteRegistrations, 
  getFillRates, 
  getClassesByDepartment 
} from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const DistributedQueries = () => {
  const [activeReport, setActiveReport] = useState('students-per-site');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reportData, setReportData] = useState(null);

  // GroupBy state for Report 5
  const [groupBy, setGroupBy] = useState('KHOA');

  useEffect(() => {
    fetchReport();
  }, [activeReport, groupBy]);

  const fetchReport = async () => {
    setLoading(true);
    setError('');
    try {
      let data = null;
      switch (activeReport) {
        case 'students-per-site':
          data = await getStudentsPerSite();
          break;
        case 'popular-courses':
          data = await getMostPopularCourse();
          break;
        case 'cross-site':
          data = await getCrossSiteRegistrations();
          break;
        case 'fill-rates':
          data = await getFillRates();
          break;
        case 'department':
          data = await getClassesByDepartment(groupBy);
          break;
        default:
          break;
      }
      setReportData(data);
    } catch (err) {
      console.error('Error fetching distributed report:', err);
      setError(`Không thể thực hiện truy vấn phân tán: ${err.response?.data?.detail || err.message}`);
      setReportData(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h2 className="text-2xl font-black text-gray-800 uppercase">Truy vấn Phân tán & Thống kê</h2>
        <p className="text-gray-500 text-xs mt-1">Truy vấn chéo site, Linked Servers và tổng hợp dữ liệu thời gian thực</p>
      </div>

      {/* Report Switcher Tabs */}
      <div className="flex flex-wrap border-b border-gray-200 gap-1">
        <button
          onClick={() => setActiveReport('students-per-site')}
          className={`py-3 px-4 font-bold text-xs rounded-t-lg transition-all ${
            activeReport === 'students-per-site'
              ? 'bg-red-700 text-white shadow-sm'
              : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
          }`}
        >
          📊 Phân bố SV theo Site
        </button>
        <button
          onClick={() => setActiveReport('popular-courses')}
          className={`py-3 px-4 font-bold text-xs rounded-t-lg transition-all ${
            activeReport === 'popular-courses'
              ? 'bg-red-700 text-white shadow-sm'
              : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
          }`}
        >
          🔥 Học phần Phổ biến Nhất
        </button>
        <button
          onClick={() => setActiveReport('cross-site')}
          className={`py-3 px-4 font-bold text-xs rounded-t-lg transition-all ${
            activeReport === 'cross-site'
              ? 'bg-red-700 text-white shadow-sm'
              : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
          }`}
        >
          🔄 Đăng ký Chéo Cơ sở
        </button>
        <button
          onClick={() => setActiveReport('fill-rates')}
          className={`py-3 px-4 font-bold text-xs rounded-t-lg transition-all ${
            activeReport === 'fill-rates'
              ? 'bg-red-700 text-white shadow-sm'
              : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
          }`}
        >
          📈 Tỷ lệ lấp đầy Lớp HP
        </button>
        <button
          onClick={() => setActiveReport('department')}
          className={`py-3 px-4 font-bold text-xs rounded-t-lg transition-all ${
            activeReport === 'department'
              ? 'bg-red-700 text-white shadow-sm'
              : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
          }`}
        >
          🏛️ Thống kê theo Khoa/Cơ sở
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded shadow-sm">
          <p className="font-semibold">Lỗi thực thi Stored Procedure:</p>
          <p className="text-xs mt-1 font-mono">{error}</p>
          <div className="mt-3 text-xs text-red-600 bg-red-100/50 p-2 rounded">
            💡 <strong>Gợi ý:</strong> Hãy chắc chắn các SP và Linked Server trong SSMS đã được tạo thành công ở cả 3 Database.
          </div>
        </div>
      )}

      {/* Main Table/Report Display */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="py-20"><LoadingSpinner message="Đang kết nối Linked Server và truy vấn dữ liệu..." /></div>
        ) : (
          <div className="p-6">
            
            {/* Report 1: Students Per Site */}
            {activeReport === 'students-per-site' && reportData && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-bold text-gray-800 text-base">Thống kê Phân bổ Sinh viên vật lý</h3>
                  <p className="text-gray-400 text-xs mt-0.5">Dữ liệu phân mảnh ngang đếm số lượng sinh viên lưu trữ tại mỗi Site</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-gray-600">
                      <thead className="bg-gray-50 text-gray-700 uppercase text-xs">
                        <tr>
                          <th className="px-4 py-3">Cơ sở</th>
                          <th className="px-4 py-3 text-center">Số SV (SITE1)</th>
                          <th className="px-4 py-3 text-center">Số SV (SITE2)</th>
                          <th className="px-4 py-3 text-center font-bold">Tổng cộng</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {reportData.map((row) => (
                          <tr key={row.MaCS} className="hover:bg-gray-50">
                            <td className="px-4 py-4 font-bold text-gray-800">{row.TenCS}</td>
                            <td className="px-4 py-4 text-center">{row.SoSV_Site1}</td>
                            <td className="px-4 py-4 text-center">{row.SoSV_Site2}</td>
                            <td className="px-4 py-4 text-center font-bold text-red-600">{row.TongSoSV}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pure CSS Visual Bar Chart */}
                  <div className="space-y-4 bg-gray-50 p-6 rounded-xl border border-gray-150">
                    <h4 className="font-bold text-gray-700 text-xs uppercase tracking-wider">Trực quan hóa phân bổ</h4>
                    {reportData.map((row) => {
                      const total = reportData.reduce((s, r) => s + (r.TongSoSV || 0), 0);
                      const percent = total > 0 ? ((row.TongSoSV / total) * 100).toFixed(1) : 0;
                      return (
                        <div key={row.MaCS} className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold">
                            <span className="text-gray-700">{row.TenCS}</span>
                            <span className="text-red-700 font-bold">{row.TongSoSV} SV ({percent}%)</span>
                          </div>
                          <div className="w-full bg-gray-200 h-3.5 rounded-full overflow-hidden flex">
                            <div 
                              className="bg-green-500 h-full" 
                              style={{ width: `${row.TongSoSV > 0 ? (row.SoSV_Site1 / row.TongSoSV) * percent : 0}%` }}
                              title={`Lưu trữ tại Site 1 (Ngọc Trục): ${row.SoSV_Site1} SV`}
                            />
                            <div 
                              className="bg-blue-500 h-full" 
                              style={{ width: `${row.TongSoSV > 0 ? (row.SoSV_Site2 / row.TongSoSV) * percent : 0}%` }}
                              title={`Lưu trữ tại Site 2 (Cầu Giấy): ${row.SoSV_Site2} SV`}
                            />
                          </div>
                        </div>
                      );
                    })}
                    <div className="flex space-x-4 text-[10px] text-gray-400 font-semibold justify-end pt-2">
                      <span className="flex items-center"><span className="w-2.5 h-2.5 bg-green-500 rounded-full mr-1"></span> QLDT_NGOCTRUC (SITE1)</span>
                      <span className="flex items-center"><span className="w-2.5 h-2.5 bg-blue-500 rounded-full mr-1"></span> QLDT_CAUGIAY (SITE2)</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Report 2: Most Popular Course */}
            {activeReport === 'popular-courses' && reportData && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-bold text-gray-800 text-base">Học phần có lượng đăng ký nhiều nhất</h3>
                  <p className="text-gray-400 text-xs mt-0.5">Gọi Stored Procedure <code className="bg-gray-150 px-1 rounded text-red-900">sp_TimHocPhan_SVDangKyNhieuNhat</code> từ database GLOBAL</p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-gray-600">
                    <thead className="bg-gray-50 text-gray-700 uppercase text-xs">
                      <tr>
                        <th className="px-4 py-3">Mã HP</th>
                        <th className="px-4 py-3">Tên Học Phần</th>
                        <th className="px-4 py-3">Số Tín Chỉ</th>
                        <th className="px-4 py-3">Mã Khoa</th>
                        <th className="px-4 py-3 text-center font-bold">Số lượt Đăng ký</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {reportData.map((row, index) => (
                        <tr key={row.MaHP || index} className="hover:bg-gray-50">
                          <td className="px-4 py-4 font-bold text-gray-800">{row.MaHP || row.ma_hp}</td>
                          <td className="px-4 py-4 font-semibold text-gray-700">{row.TenHP || row.ten_hp}</td>
                          <td className="px-4 py-4">{row.SoTC || row.so_tin_chi}</td>
                          <td className="px-4 py-4">{row.Khoa || row.ma_khoa}</td>
                          <td className="px-4 py-4 text-center font-black text-red-700 text-base">
                            {row.TongSoSVDangKy || row.so_luot_dang_ky || 0}
                          </td>
                        </tr>
                      ))}
                      {reportData.length === 0 && (
                        <tr>
                          <td colSpan="5" className="px-4 py-8 text-center text-gray-400">Không có dữ liệu lượt đăng ký.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Report 3: Cross-Site Registrations */}
            {activeReport === 'cross-site' && reportData && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-bold text-gray-800 text-base">Học sinh đăng ký chéo cơ sở</h3>
                  <p className="text-gray-400 text-xs mt-0.5">
                    Thống kê sinh viên thuộc Cơ sở này nhưng đăng ký các lớp học phần được mở ở Cơ sở khác 
                    (<code className="bg-gray-150 px-1 rounded text-red-900">sp_DangKy_ChéoCoSo</code>).
                  </p>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  {/* Site 1 Cross Registrations */}
                  <div className="border border-gray-200 rounded-lg overflow-hidden">
                    <div className="bg-green-50 px-4 py-3 border-b border-green-150">
                      <h4 className="font-bold text-green-800 text-xs uppercase">Sinh viên Site 1 học chéo sang Site 2 ({reportData.site1_registrations?.length || 0})</h4>
                    </div>
                    <div className="overflow-x-auto max-h-[300px]">
                      <table className="w-full text-left text-xs text-gray-600">
                        <thead className="bg-gray-50 text-gray-700 uppercase">
                          <tr>
                            <th className="px-3 py-2.5">Mã SV</th>
                            <th className="px-3 py-2.5">Mã Lớp HP</th>
                            <th className="px-3 py-2.5">Tên Môn</th>
                            <th className="px-3 py-2.5">Cơ sở lớp</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {reportData.site1_registrations?.map((r, i) => (
                            <tr key={i} className="hover:bg-gray-50">
                              <td className="px-3 py-2 font-bold">{r.MaSV || r.ma_sv}</td>
                              <td className="px-3 py-2">{r.MaLHP || r.ma_lop_hp}</td>
                              <td className="px-3 py-2 truncate max-w-[150px]">{r.TenHP || r.ten_hp}</td>
                              <td className="px-3 py-2 text-blue-600 font-semibold">{r.MaCS_Lop || r.ma_co_so_lop || 'SITE2'}</td>
                            </tr>
                          ))}
                          {(!reportData.site1_registrations || reportData.site1_registrations.length === 0) && (
                            <tr>
                              <td colSpan="4" className="px-3 py-4 text-center text-gray-400">Không có dữ liệu đăng ký chéo.</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Site 2 Cross Registrations */}
                  <div className="border border-gray-200 rounded-lg overflow-hidden">
                    <div className="bg-blue-50 px-4 py-3 border-b border-blue-150">
                      <h4 className="font-bold text-blue-800 text-xs uppercase">Sinh viên Site 2 học chéo sang Site 1 ({reportData.site2_registrations?.length || 0})</h4>
                    </div>
                    <div className="overflow-x-auto max-h-[300px]">
                      <table className="w-full text-left text-xs text-gray-600">
                        <thead className="bg-gray-50 text-gray-700 uppercase">
                          <tr>
                            <th className="px-3 py-2.5">Mã SV</th>
                            <th className="px-3 py-2.5">Mã Lớp HP</th>
                            <th className="px-3 py-2.5">Tên Môn</th>
                            <th className="px-3 py-2.5">Cơ sở lớp</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {reportData.site2_registrations?.map((r, i) => (
                            <tr key={i} className="hover:bg-gray-50">
                              <td className="px-3 py-2 font-bold">{r.MaSV || r.ma_sv}</td>
                              <td className="px-3 py-2">{r.MaLHP || r.ma_lop_hp}</td>
                              <td className="px-3 py-2 truncate max-w-[150px]">{r.TenHP || r.ten_hp}</td>
                              <td className="px-3 py-2 text-green-600 font-semibold">{r.MaCS_Lop || r.ma_co_so_lop || 'SITE1'}</td>
                            </tr>
                          ))}
                          {(!reportData.site2_registrations || reportData.site2_registrations.length === 0) && (
                            <tr>
                              <td colSpan="4" className="px-3 py-4 text-center text-gray-400">Không có dữ liệu đăng ký chéo.</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Report 4: Fill Rates */}
            {activeReport === 'fill-rates' && reportData && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-bold text-gray-800 text-base">Tỷ lệ lấp đầy các Lớp Học phần</h3>
                  <p className="text-gray-400 text-xs mt-0.5">Truy vấn tỷ lệ sĩ số hiện tại trên sĩ số tối đa của toàn bộ lớp học phần (<code className="bg-gray-150 px-1 rounded text-red-900">sp_TyLeLapDay_LopHocPhan</code>)</p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-gray-600">
                    <thead className="bg-gray-50 text-gray-700 uppercase text-xs">
                      <tr>
                        <th className="px-4 py-3">Mã Lớp</th>
                        <th className="px-4 py-3">Tên Học phần</th>
                        <th className="px-4 py-3 text-center">Sĩ số</th>
                        <th className="px-4 py-3">Tỷ lệ lấp đầy</th>
                        <th className="px-4 py-3">Đánh giá</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {reportData.map((row, i) => {
                        const percent = (row.TyLePercent || row.ty_le || ((row.SiSoHienTai / row.SiSoToiDa) * 100) || 0);
                        const numPercent = parseFloat(percent);
                        return (
                          <tr key={row.MaLHP || i} className="hover:bg-gray-50">
                            <td className="px-4 py-4 font-bold text-gray-800">{row.MaLHP || row.ma_lop_hp}</td>
                            <td className="px-4 py-4 font-semibold text-gray-700">{row.TenHP || row.ten_hp}</td>
                            <td className="px-4 py-4 text-center">{row.SiSoHienTai || row.siso || 0}/{row.SiSoToiDa || row.siso_max || 40}</td>
                            <td className="px-4 py-4 w-[250px]">
                              <div className="flex items-center space-x-2">
                                <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                                  <div 
                                    className={`h-full ${numPercent >= 100 ? 'bg-red-500' : numPercent >= 75 ? 'bg-yellow-500' : 'bg-green-500'}`}
                                    style={{ width: `${Math.min(numPercent, 100)}%` }}
                                  />
                                </div>
                                <span className="text-xs font-bold text-gray-700 w-10 text-right">{numPercent.toFixed(0)}%</span>
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                numPercent >= 100 
                                  ? 'bg-red-100 text-red-800' 
                                  : numPercent >= 75 
                                    ? 'bg-yellow-100 text-yellow-800' 
                                    : 'bg-green-100 text-green-800'
                              }`}>
                                {numPercent >= 100 ? 'Đầy khít' : numPercent >= 75 ? 'Cao' : 'Bình thường'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                      {reportData.length === 0 && (
                        <tr>
                          <td colSpan="5" className="px-4 py-8 text-center text-gray-400">Không có lớp học phần nào được tìm thấy.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Report 5: Classes by Department */}
            {activeReport === 'department' && reportData && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                  <div>
                    <h3 className="font-bold text-gray-800 text-base">Thống kê số lượng Lớp Học phần</h3>
                    <p className="text-gray-400 text-xs mt-0.5">Nhóm và đếm số lượng lớp mở theo Khoa hoặc theo Cơ sở (<code className="bg-gray-150 px-1 rounded text-red-900">sp_ThongKe_LopTheoKhoa_CoSo</code>)</p>
                  </div>
                  
                  {/* Toggle GroupBy */}
                  <div className="flex space-x-2 bg-gray-100 p-1 rounded-lg">
                    <button
                      onClick={() => setGroupBy('KHOA')}
                      className={`px-3 py-1 text-xs font-bold rounded ${
                        groupBy === 'KHOA' ? 'bg-white text-red-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      Nhóm theo Khoa
                    </button>
                    <button
                      onClick={() => setGroupBy('COSO')}
                      className={`px-3 py-1 text-xs font-bold rounded ${
                        groupBy === 'COSO' ? 'bg-white text-red-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      Nhóm theo Cơ sở
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-gray-600">
                    <thead className="bg-gray-50 text-gray-700 uppercase text-xs">
                      <tr>
                        <th className="px-4 py-3">{groupBy === 'KHOA' ? 'Tên Khoa' : 'Mã Cơ Sở'}</th>
                        <th className="px-4 py-3 text-center font-bold">Số lượng Lớp HP đã mở</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {reportData.map((row, i) => (
                        <tr key={i} className="hover:bg-gray-50">
                          <td className="px-4 py-4 font-bold text-gray-850">
                            {groupBy === 'KHOA' 
                              ? (row.TenKhoa || row.ten_khoa || row.Khoa || row.ma_khoa) 
                              : (row.MaCS || row.ma_co_so || row.TenCS || 'SITE')}
                          </td>
                          <td className="px-4 py-4 text-center font-extrabold text-red-600 text-base">
                            {row.SoLuongLop || row.so_luong_lop || row.cnt || 0}
                          </td>
                        </tr>
                      ))}
                      {reportData.length === 0 && (
                        <tr>
                          <td colSpan="2" className="px-4 py-8 text-center text-gray-400">Không có dữ liệu.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default DistributedQueries;
