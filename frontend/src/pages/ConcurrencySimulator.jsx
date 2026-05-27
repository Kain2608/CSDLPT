import React, { useState, useEffect } from 'react';
import { useSite } from '../context/SiteContext';
import { getLopHocPhan, batchRegister, deadlockDemo } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const ConcurrencySimulator = () => {
  const { currentSite, siteInfo } = useSite();

  // Navigation tabs
  const [activeTab, setActiveTab] = useState('concurrency');

  // Common State
  const [loading, setLoading] = useState(false);
  const [classes, setClasses] = useState([]);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Concurrency State
  const [selectedClass, setSelectedClass] = useState('');
  const [studentsInput, setStudentsInput] = useState('');
  const [simulationResults, setSimulationResults] = useState(null);

  // Deadlock State
  const [deadlockResult, setDeadlockResult] = useState(null);
  const [deadlockLogs, setDeadlockLogs] = useState([]);

  useEffect(() => {
    fetchClasses();
  }, [currentSite]);

  const fetchClasses = async () => {
    try {
      const data = await getLopHocPhan(currentSite, 100);
      setClasses(Array.isArray(data) ? data : []);
      if (data.length > 0) {
        setSelectedClass(data[0].MaLHP || data[0].ma_lop_hp);
        
        // Auto-generate test student list based on class site
        const siteNum = currentSite === 'SITE2' ? '002' : '001';
        const testStudents = Array.from({ length: 12 }, (_, i) => {
          const index = String(i + 1).padStart(3, '0');
          return `SV${siteNum}${index}`;
        }).join('\n');
        setStudentsInput(testStudents);
      }
    } catch (err) {
      console.error('Error loading classes:', err);
    }
  };

  const handleRunConcurrency = async () => {
    if (!selectedClass) {
      setError('Vui lòng chọn một lớp học phần để test.');
      return;
    }
    setError('');
    setSuccessMsg('');
    setSimulationResults(null);
    setLoading(true);

    const studentIds = studentsInput
      .split('\n')
      .map(id => id.trim().toUpperCase())
      .filter(id => id.length > 0);

    if (studentIds.length === 0) {
      setError('Danh sách mã sinh viên không được để trống.');
      setLoading(false);
      return;
    }

    const registrations = studentIds.map(id => ({
      MaSV: id,
      MaLHP: selectedClass
    }));

    try {
      const res = await batchRegister(registrations, currentSite);
      setSimulationResults(res);
      setSuccessMsg(`Đã xử lý xong ${res.total} giao dịch đăng ký đồng thời!`);
      fetchClasses(); // Refresh capacity
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Lỗi hệ thống khi gửi request đồng thời.');
    } finally {
      setLoading(false);
    }
  };

  const handleRunDeadlock = async () => {
    setError('');
    setSuccessMsg('');
    setDeadlockResult(null);
    setLoading(true);
    setDeadlockLogs([]);

    // Step-by-step UI simulation logs
    const addLog = (msg, delay) => {
      return new Promise(resolve => {
        setTimeout(() => {
          setDeadlockLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
          resolve();
        }, delay);
      });
    };

    await addLog('Khởi tạo Session A: Bắt đầu giao dịch đăng ký Sinh viên 1...', 200);
    await addLog('Khởi tạo Session B: Bắt đầu giao dịch đăng ký Sinh viên 2...', 300);
    await addLog('Session A: Thực hiện cập nhật hàng khóa Lớp HP 1 (Nhận Update Lock)...', 400);
    await addLog('Session B: Thực hiện cập nhật hàng khóa Lớp HP 2 (Nhận Update Lock)...', 400);
    await addLog('Session A: Yêu cầu truy cập hàng khóa Lớp HP 2 (Đang đợi Session B giải phóng)...', 500);
    await addLog('Session B: Yêu cầu truy cập hàng khóa Lớp HP 1 (Đang đợi Session A giải phóng)...', 500);
    await addLog('⚠️ Phát hiện xung đột vòng lặp khóa (Cycle Lock Conflict) trong SQL Server Engine...', 200);
    await addLog('Gửi yêu cầu kiểm tra thực tế lên SSMS...', 100);

    try {
      const res = await deadlockDemo(currentSite);
      setDeadlockResult(res);
      if (res.is_deadlock) {
        setSuccessMsg('Mô phỏng thành công! SQL Server đã phát hiện Deadlock.');
      } else {
        setSuccessMsg('Giao dịch kết thúc nhưng không xảy ra lỗi deadlock (Có thể do dữ liệu hoặc thời gian chờ).');
      }
    } catch (err) {
      const detail = err.response?.data?.detail || err.message || '';
      if (detail.toLowerCase().includes('1205') || detail.toLowerCase().includes('deadlock')) {
        setDeadlockResult({
          success: false,
          is_deadlock: true,
          message: 'Giao dịch bị hủy bởi SQL Server (Deadlock Victim)!',
          detail: detail
        });
        setSuccessMsg('Mô phỏng thành công! SQL Server đã bắt được lỗi Deadlock.');
      } else {
        setError(detail || 'Lỗi không xác định khi chạy deadlock.');
      }
    } finally {
      setLoading(false);
    }
  };

  const getSelectedClassDetails = () => {
    return classes.find(c => (c.MaLHP || c.ma_lop_hp) === selectedClass);
  };

  const activeClass = getSelectedClassDetails();

  return (
    <div className="space-y-6">
      {/* Navigation tabs */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => { setActiveTab('concurrency'); setError(''); setSuccessMsg(''); }}
          className={`py-3 px-6 font-bold text-sm border-b-2 transition-all ${
            activeTab === 'concurrency'
              ? 'border-red-600 text-red-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          ⚡ Đăng ký đồng thời (Tránh vượt Sĩ số)
        </button>
        <button
          onClick={() => { setActiveTab('deadlock'); setError(''); setSuccessMsg(''); }}
          className={`py-3 px-6 font-bold text-sm border-b-2 transition-all ${
            activeTab === 'deadlock'
              ? 'border-red-600 text-red-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          🔒 Mô phỏng Deadlock & Xử lý Transaction
        </button>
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

      {/* Tab Content: Concurrency */}
      {activeTab === 'concurrency' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-4">
            <h3 className="font-bold text-gray-800 text-sm">Cấu hình mô phỏng</h3>
            
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Chọn Lớp học phần</label>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="w-full bg-white border border-gray-200 rounded-lg p-2.5 text-sm font-semibold focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
              >
                {classes.map((c) => (
                  <option key={c.MaLHP || c.ma_lop_hp} value={c.MaLHP || c.ma_lop_hp}>
                    {c.MaLHP || c.ma_lop_hp} - {c.TenHP || c.ten_hp}
                  </option>
                ))}
              </select>
            </div>

            {activeClass && (
              <div className="bg-gray-50 p-3 rounded-lg text-xs space-y-1">
                <p className="text-gray-500">Thông tin lớp chọn:</p>
                <p className="font-bold text-gray-700">Môn: {activeClass.TenHP || activeClass.ten_hp}</p>
                <p className="font-bold text-gray-700">
                  Sĩ số hiện tại:{' '}
                  <span className="text-red-600 font-extrabold">
                    {activeClass.SiSoHienTai || activeClass.so_luong_da_dang_ky || 0}
                  </span>{' '}
                  / {activeClass.SiSoToiDa || activeClass.si_so_toi_da || 40}
                </p>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                Danh sách MSV (Mỗi sinh viên 1 dòng)
              </label>
              <textarea
                rows="8"
                value={studentsInput}
                onChange={(e) => setStudentsInput(e.target.value)}
                className="w-full border border-gray-200 rounded-lg p-2.5 text-sm font-mono focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                placeholder="Nhập mã sinh viên..."
              />
              <span className="text-[10px] text-gray-400">
                💡 Tip: Hãy tạo nhiều sinh viên hơn khoảng trống còn lại của lớp để kiểm chứng giao dịch bị chặn khi sĩ số vượt ngưỡng.
              </span>
            </div>

            <button
              onClick={handleRunConcurrency}
              disabled={loading}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 rounded-lg text-sm transition-colors shadow-sm disabled:opacity-50"
            >
              {loading ? 'Đang chạy mô phỏng...' : '⚡ Chạy đăng ký đồng thời'}
            </button>
          </div>

          {/* Results table */}
          <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col justify-between">
            <div>
              <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
                <h3 className="font-bold text-gray-700 uppercase text-sm">Kết quả xử lý giao dịch đồng thời</h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-600">
                  <thead className="bg-gray-100 text-gray-700 uppercase text-xs">
                    <tr>
                      <th className="px-4 py-3">Mã Sinh Viên</th>
                      <th className="px-4 py-3">Trạng thái</th>
                      <th className="px-4 py-3">Chi tiết từ SQL Server SP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {simulationResults ? (
                      simulationResults.results.map((r, i) => (
                        <tr key={i} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-semibold text-gray-800">{r.ma_sv}</td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              r.success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}>
                              {r.success ? 'Thành công' : 'Thất bại'}
                            </span>
                          </td>
                          <td className={`px-4 py-3 text-xs ${r.success ? 'text-gray-500' : 'text-red-600 font-medium'}`}>
                            {r.message}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="3" className="px-4 py-8 text-center text-gray-400">
                          Nhấn nút "Chạy đăng ký đồng thời" để kiểm tra tính toàn vẹn của CSDL SSMS.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {simulationResults && (
              <div className="bg-gray-50 p-4 border-t border-gray-100 flex justify-around text-xs font-bold text-gray-500">
                <span>Tổng yêu cầu: {simulationResults.total}</span>
                <span className="text-green-600">Thành công: {simulationResults.success}</span>
                <span className="text-red-600">Bị từ chối: {simulationResults.failed}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab Content: Deadlock */}
      {activeTab === 'deadlock' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-4">
            <h3 className="font-bold text-gray-800 text-sm">Điều khiển mô phỏng</h3>
            <p className="text-gray-500 text-xs">
              Mô phỏng deadlock bằng cách tạo ra hai phiên giao dịch (Sessions) cố gắng khóa và cập nhật chéo tài nguyên của nhau 
              trên cùng một cơ sở dữ liệu ({siteInfo[currentSite]?.name}).
            </p>

            <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 p-4 rounded-lg text-xs space-y-2">
              <p className="font-bold">Cách hoạt động ở SQL Server:</p>
              <ul className="list-decimal list-inside space-y-1">
                <li>Session 1 bắt đầu Transaction, khóa Lớp A.</li>
                <li>Session 2 bắt đầu Transaction, khóa Lớp B.</li>
                <li>Session 1 cố gắng khóa Lớp B (bị block).</li>
                <li>Session 2 cố gắng khóa Lớp A (bị block).</li>
                <li>SQL Server phát hiện vòng lặp deadlock, tự động chọn 1 session làm <strong>Victim</strong> và trả về <strong>Error 1205</strong>.</li>
              </ul>
            </div>

            <button
              onClick={handleRunDeadlock}
              disabled={loading}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 rounded-lg text-sm transition-colors shadow-sm disabled:opacity-50"
            >
              {loading ? 'Đang chạy mô phỏng...' : '🔥 Khởi chạy Deadlock Demo'}
            </button>
          </div>

          <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col justify-between min-h-[450px]">
            <div>
              <h3 className="font-bold text-gray-700 uppercase text-sm mb-4">Nhật ký xử lý lock và deadlock</h3>
              
              <div className="bg-gray-900 text-green-400 p-4 rounded-lg font-mono text-xs space-y-1.5 h-64 overflow-y-auto mb-4">
                {deadlockLogs.length > 0 ? (
                  deadlockLogs.map((log, i) => (
                    <div key={i}>{log}</div>
                  ))
                ) : (
                  <div className="text-gray-500 italic">Nhật ký trống. Chờ chạy mô phỏng...</div>
                )}
                {loading && <div className="text-yellow-400 animate-pulse">Running query on SSMS...</div>}
              </div>

              {deadlockResult && (
                <div className={`p-4 rounded-lg border text-sm ${
                  deadlockResult.is_deadlock
                    ? 'bg-red-50 border-red-200 text-red-800'
                    : 'bg-green-50 border-green-200 text-green-800'
                }`}>
                  <p className="font-bold">Kết quả thực tế từ SSMS Engine:</p>
                  <p className="mt-1">{deadlockResult.message}</p>
                  {deadlockResult.detail && (
                    <pre className="mt-2 text-xs bg-red-100/50 p-2 rounded overflow-x-auto whitespace-pre-wrap font-mono">
                      {deadlockResult.detail}
                    </pre>
                  )}
                </div>
              )}
            </div>

            <div className="text-xs text-gray-400 border-t border-gray-100 pt-4">
              💡 <strong>Ghi chú:</strong> Chức năng này yêu cầu Stored Procedure <code className="bg-gray-150 px-1 rounded">sp_MoPhong_DeadLock</code> đã được cài đặt thành công ở SQL Server.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ConcurrencySimulator;
