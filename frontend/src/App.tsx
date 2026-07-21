import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import RequestsList from './components/RequestsList';
import RaiseRequest from './components/RaiseRequest';
import AssignEmployee from './components/AssignEmployee';
import JobDashboard from './components/JobDashboard';
import EmployeeProfiles from './components/EmployeeProfiles';
import Reports from './components/Reports';

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Navigate to="/requests" replace />} />
        <Route path="/requests" element={<RequestsList />} />
        <Route path="/requests/new" element={<RaiseRequest />} />
        <Route path="/requests/:id/assign" element={<AssignEmployee />} />
        <Route path="/employees" element={<EmployeeProfiles />} />
        <Route path="/dashboard" element={<JobDashboard />} />
        <Route path="/reports" element={<Reports />} />
      </Routes>
    </Layout>
  );
}

export default App;
