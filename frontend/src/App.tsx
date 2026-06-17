import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import EmployeesPage from './pages/EmployeesPage';
import RecordsPage from './pages/RecordsPage';
import CorrectionRequestsPage from './pages/Correction-requestsPage';
import DepartmentsPage from './pages/DepartmentsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/attendance" element={<Layout><RecordsPage /></Layout>} />
        <Route path="/corrections" element={<Layout><CorrectionRequestsPage /></Layout>} />
        <Route path="/employees" element={<Layout><EmployeesPage /></Layout>} />
        <Route path="/departments" element={<Layout><DepartmentsPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;