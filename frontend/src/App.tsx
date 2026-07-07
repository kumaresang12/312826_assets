import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import LogoutPage from './pages/LogoutPage';
import AttendancePage from './pages/AttendancePage';
import SummaryPage from './pages/SummaryPage';
import TrendsPage from './pages/TrendsPage';
import ReportsPage from './pages/ReportsPage';
import PreferencesPage from './pages/PreferencesPage';
import ImportsPage from './pages/ImportsPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/logout" element={<LogoutPage />} />
        <Route path="/dashboard" element={<Layout><AttendancePage /></Layout>} />
        <Route path="/summary" element={<Layout><SummaryPage /></Layout>} />
        <Route path="/trends" element={<Layout><TrendsPage /></Layout>} />
        <Route path="/reports" element={<Layout><ReportsPage /></Layout>} />
        <Route path="/notifications" element={<Layout><PreferencesPage /></Layout>} />
        <Route path="/admin/imports" element={<Layout><ImportsPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;