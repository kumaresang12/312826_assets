import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import EmployeesPage from './pages/EmployeesPage';
import AttendancePage from './pages/AttendancePage';
import SchedulesPage from './pages/SchedulesPage';
import OvertimeRequestsPage from './pages/Overtime-requestsPage';
import AttendanceSummaryPage from './pages/Attendance-summaryPage';
import { BASE } from './api-client';

const basename = BASE;

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<AttendanceSummaryPage />} />
          <Route path="/employees" element={<EmployeesPage />} />
          <Route path="/attendance" element={<AttendancePage />} />
          <Route path="/schedules" element={<SchedulesPage />} />
          <Route path="/overtime" element={<OvertimeRequestsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;