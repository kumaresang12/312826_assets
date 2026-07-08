import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DailyPage from './pages/DailyPage';
import UsersPage from './pages/UsersPage';
import ClassesPage from './pages/ClassesPage';
import StudentsPage from './pages/StudentsPage';
import AttendancePage from './pages/AttendancePage';
import BulkPage from './pages/BulkPage';
import SummaryPage from './pages/SummaryPage';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export default function App() {
  const basename = BASE;

  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<DailyPage />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/classes" element={<ClassesPage />} />
          <Route path="/students" element={<StudentsPage />} />
          <Route path="/attendance" element={<AttendancePage />} />
          <Route path="/bulk" element={<BulkPage />} />
          <Route path="/reports" element={<SummaryPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}