import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import RegisterPage from './pages/RegisterPage';
import VerifyEmailPage from './pages/Verify-emailPage';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/StudentsPage';
import ActivityLogPage from './pages/Audit-logsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/profile" element={<Layout><ProfilePage /></Layout>} />
        <Route path="/profile/activity" element={<Layout><ActivityLogPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;