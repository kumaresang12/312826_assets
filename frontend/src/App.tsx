import { Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import RequestsList from './components/RequestsList';
import RaiseRequest from './components/RaiseRequest';
import AssignEmployee from './components/AssignEmployee';
import JobDashboard from './components/JobDashboard';
import EmployeeProfiles from './components/EmployeeProfiles';
import Reports from './components/Reports';
import PersonalWorklist from './components/PersonalWorklist';

function SettingsPage() {
  return (
    <div className="main-content">
      <header className="page-header">
        <h1 className="page-header-title">Settings</h1>
      </header>
      <div style={{ padding: 'var(--space-6)' }}>
        <div className="card">
          <p style={{ color: 'var(--color-gray-500)' }}>Settings page coming soon...</p>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <div className="app-layout">
      <Sidebar requestCount={12} />
      <Routes>
        <Route path="/" element={<RequestsList />} />
        <Route path="/requests" element={<RequestsList />} />
        <Route path="/requests/new" element={<RaiseRequest />} />
        <Route path="/requests/:requestId/assign" element={<AssignEmployee />} />
        <Route path="/employees" element={<EmployeeProfiles />} />
        <Route path="/dashboard" element={<JobDashboard />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/worklist" element={<PersonalWorklist />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>
    </div>
  );
}
