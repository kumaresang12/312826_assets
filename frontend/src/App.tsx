import { Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import RequestsList from './components/RequestsList';
import RaiseRequest from './components/RaiseRequest';
import AssignEmployee from './components/AssignEmployee';
import Dashboard from './components/Dashboard';
import EmployeeProfiles from './components/EmployeeProfiles';
import Reports from './components/Reports';

function App() {
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Navigate to="/requests" replace />} />
          <Route path="/requests" element={<RequestsList />} />
          <Route path="/requests/new" element={<RaiseRequest />} />
          <Route path="/requests/:ticketId/assign" element={<AssignEmployee />} />
          <Route path="/employees" element={<EmployeeProfiles />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/reports" element={<Reports />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
