import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// API CoSo
export const getCoSo = async (site = 'GLOBAL') => {
  const response = await api.get(`/api/coso?site=${site}`);
  return response.data;
};

// API HocPhan
export const getHocPhan = async (site = 'GLOBAL') => {
  const response = await api.get(`/api/hocphan?site=${site}`);
  return response.data;
};

// API SinhVien
export const getSinhVien = async (site = 'SITE1', limit = 50) => {
  const response = await api.get(`/api/sinhvien?site=${site}&limit=${limit}`);
  return response.data;
};

export const getSinhVienById = async (maSV) => {
  const response = await api.get(`/api/sinhvien/${maSV}`);
  return response.data;
};

export const createSinhVien = async (studentData) => {
  const response = await api.post('/api/sinhvien', studentData);
  return response.data;
};

// API LopHocPhan
export const getLopHocPhan = async (site = 'SITE1', limit = 50) => {
  const response = await api.get(`/api/lophocphan?site=${site}&limit=${limit}`);
  return response.data;
};

// API DangKy
export const registerCourse = async (maSV, maLHP) => {
  const response = await api.post('/api/dangky', { MaSV: maSV, MaLHP: maLHP });
  return response.data;
};

export const unregisterCourse = async (maSV, maLHP) => {
  const response = await api.delete(`/api/dangky/${maSV}/${maLHP}`);
  return response.data;
};

export const getDangKyBySinhVien = async (maSV) => {
  const response = await api.get(`/api/dangky/${maSV}`);
  return response.data;
};

// API Concurrency
export const batchRegister = async (registrations, site = 'SITE1') => {
  const response = await api.post('/api/concurrency/register-batch', {
    registrations,
    site
  });
  return response.data;
};

export const deadlockDemo = async (site = 'SITE1') => {
  const response = await api.post(`/api/concurrency/deadlock-demo?site=${site}`);
  return response.data;
};

// API Distributed Queries
export const getStudentsPerSite = async () => {
  const response = await api.get('/api/distributed/students-per-site');
  return response.data;
};

export const getMostPopularCourse = async () => {
  const response = await api.get('/api/distributed/most-popular-course');
  return response.data;
};

export const getCrossSiteRegistrations = async () => {
  const response = await api.get('/api/distributed/cross-site-registrations');
  return response.data;
};

export const getFillRates = async () => {
  const response = await api.get('/api/distributed/fill-rates');
  return response.data;
};

export const getClassesByDepartment = async (groupBy = 'KHOA') => {
  const response = await api.get(`/api/distributed/classes-by-department?groupBy=${groupBy}`);
  return response.data;
};

// Health check
export const healthCheck = async () => {
  const response = await api.get('/api/health');
  return response.data;
};

export default api;
