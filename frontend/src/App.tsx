import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import StudentsPage from './pages/StudentsPage';
import StudentDetailPage from './pages/Attendance-historyPage';
import ClassesPage from './pages/ClassesPage';
import RosterPage from './pages/RosterPage';
import AttendanceRecordsPage from './pages/RecordsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/roster" element={<Layout><RosterPage /></Layout>} />
        <Route path="/students" element={<Layout><StudentsPage /></Layout>} />
        <Route path="/students/:id" element={<Layout><StudentDetailPage /></Layout>} />
        <Route path="/classes" element={<Layout><ClassesPage /></Layout>} />
        <Route path="/records" element={<Layout><AttendanceRecordsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;