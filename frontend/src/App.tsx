import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import RegisterPage from './pages/RegisterPage';
import UploadPage from './pages/UploadPage';
import LoginPage from './pages/LoginPage';
import SubmissionsPage from './pages/SubmissionsPage';
import ReviewPage from './pages/ReviewPage';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export default function App() {
  const basename = BASE;

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/register" />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/upload/:studentId" element={<UploadPage />} />
        <Route path="/admin/login" element={<LoginPage />} />
        <Route path="/admin" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/admin/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/admin/submissions" element={<Layout><SubmissionsPage /></Layout>} />
        <Route path="/admin/submissions/:submissionId" element={<Layout><ReviewPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}