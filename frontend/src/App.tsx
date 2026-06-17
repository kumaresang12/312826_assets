import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import LogoutPage from './pages/LogoutPage';
import EmployeesPage from './pages/EmployeesPage';
import DepartmentsPage from './pages/DepartmentsPage';
import CheckInPage from './pages/Check-inPage';
import CheckOutPage from './pages/Check-outPage';
import RecordsPage from './pages/RecordsPage';
import MyRecordsPage from './pages/My-recordsPage';
import TodayStatusPage from './pages/Today-statusPage';
import CorrectionsPage from './pages/CorrectionsPage';
import ApprovePage from './pages/ApprovePage';
import RejectPage from './pages/RejectPage';
import AttendancePage from './pages/AttendancePage';
import SummaryPage from './pages/SummaryPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/logout" element={<LogoutPage />} />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><TodayStatusPage /></Layout>} />
        <Route path="/my-records" element={<Layout><MyRecordsPage /></Layout>} />
        <Route path="/team" element={<Layout><AttendancePage /></Layout>} />
        <Route path="/team/summary" element={<Layout><SummaryPage /></Layout>} />
        <Route path="/attendance/records" element={<Layout><RecordsPage /></Layout>} />
        <Route path="/attendance/check-in" element={<Layout><CheckInPage /></Layout>} />
        <Route path="/attendance/check-out" element={<Layout><CheckOutPage /></Layout>} />
        <Route path="/corrections" element={<Layout><CorrectionsPage /></Layout>} />
        <Route path="/corrections/:id/approve" element={<Layout><ApprovePage /></Layout>} />
        <Route path="/corrections/:id/reject" element={<Layout><RejectPage /></Layout>} />
        <Route path="/employees" element={<Layout><EmployeesPage /></Layout>} />
        <Route path="/departments" element={<Layout><DepartmentsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;