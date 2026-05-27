import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { SiteProvider } from './context/SiteContext';
import Header from './components/Header';
import Sidebar from './components/Sidebar';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import Dashboard from './pages/Dashboard';
import Registration from './pages/Registration';
import ConcurrencySimulator from './pages/ConcurrencySimulator';
import DistributedQueries from './pages/DistributedQueries';
import StudentManagement from './pages/StudentManagement';

// Private Route Layout Wrapper
const MainLayout = () => {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <Sidebar />
      <div className="pl-64 pt-16 min-h-screen">
        <div className="p-8">
          <Routes>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="registration" element={<Registration />} />
            <Route path="concurrency" element={<ConcurrencySimulator />} />
            <Route path="distributed-queries" element={<DistributedQueries />} />
            <Route path="students" element={<StudentManagement />} />
            {/* Redirect roles to dashboard */}
            <Route path="student" element={<Navigate to="/dashboard" replace />} />
            <Route path="teacher" element={<Navigate to="/dashboard" replace />} />
            <Route index element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  );
};

function App() {
  return (
    <SiteProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/admin" element={<AdminDashboard />} />
          
          {/* Main Layout containing all sidebar routes */}
          <Route path="/*" element={<MainLayout />} />
        </Routes>
      </Router>
    </SiteProvider>
  );
}

export default App;
