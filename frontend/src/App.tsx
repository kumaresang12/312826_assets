import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import EmployeesPage from './pages/EmployeesPage';
import EmployeeDetailPage from './pages/EmployeeDetailPage';
import TrainingProgramsPage from './pages/Training-programsPage';
import AssignmentsPage from './pages/AssignmentsPage';
import AssignmentDetailPage from './pages/AssignmentDetailPage';
import EscalationsPage from './pages/EscalationsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/employees" element={<Layout><EmployeesPage /></Layout>} />
        <Route path="/employees/:id" element={<Layout><EmployeeDetailPage /></Layout>} />
        <Route path="/programs" element={<Layout><TrainingProgramsPage /></Layout>} />
        <Route path="/assignments" element={<Layout><AssignmentsPage /></Layout>} />
        <Route path="/assignments/:id" element={<Layout><AssignmentDetailPage /></Layout>} />
        <Route path="/escalations" element={<Layout><EscalationsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;