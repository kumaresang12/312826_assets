import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import StudentsPage from './pages/StudentsPage';
import StudentPage from './pages/StudentPage';
import ClassesPage from './pages/ClassesPage';
import AttendancePage from './pages/AttendancePage';
import AttendanceSummaryPage from './pages/Attendance-summaryPage';
import ExportPage from './pages/ExportPage';
import BulkPage from './pages/BulkPage';
import ValidatePage from './pages/ValidatePage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/students" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/students/:id" element={<Layout><StudentPage /></Layout>} />
        <Route path="/classes" element={<Layout><ClassesPage /></Layout>} />
        <Route path="/classes/:id" element={<Layout><StudentPage /></Layout>} />
        <Route path="/attendance" element={<Layout><AttendancePage /></Layout>} />
        <Route path="/attendance/:id" element={<Layout><AttendancePage /></Layout>} />
        <Route path="/reports" element={<Layout><AttendanceSummaryPage /></Layout>} />
        <Route path="/export" element={<Layout><ExportPage /></Layout>} />
        <Route path="/bulk" element={<Layout><BulkPage /></Layout>} />
        <Route path="/validate" element={<Layout><ValidatePage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;