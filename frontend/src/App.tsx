import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import StudentsPage from './pages/StudentsPage';
import ClassSectionsPage from './pages/Class-sectionsPage';
import TeachersPage from './pages/TeachersPage';
import AttendancePage from './pages/AttendancePage';
import AttendanceHistoryPage from './pages/BulkPage';
import StudentDetailPage from './pages/SummaryPage';
import ClassSectionDetailPage from './pages/Recent-attendancePage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/students" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/students/:id" element={<Layout><StudentDetailPage /></Layout>} />
        <Route path="/class-sections" element={<Layout><ClassSectionsPage /></Layout>} />
        <Route path="/class-sections/:id" element={<Layout><ClassSectionDetailPage /></Layout>} />
        <Route path="/teachers" element={<Layout><TeachersPage /></Layout>} />
        <Route path="/attendance" element={<Layout><AttendancePage /></Layout>} />
        <Route path="/attendance/history" element={<Layout><AttendanceHistoryPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;