import { Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import ServiceDeskNav from './components/ServiceDeskNav';
import MyWorklist from './components/MyWorklist';
import WorklistFilter from './components/WorklistFilter';
import RequestsList from './components/RequestsList';
import RaiseRequest from './components/RaiseRequest';
import AssignEmployee from './components/AssignEmployee';
import JobDashboard from './components/JobDashboard';
import EmployeeProfiles from './components/EmployeeProfiles';

function App() {
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="app-main">
        <ServiceDeskNav />
        <div className="app-content">
          <Routes>
            {/* Default redirect to worklist */}
            <Route path="/" element={<Navigate to="/worklist" replace />} />
            
            {/* Worklist routes */}
            <Route path="/worklist" element={<MyWorklist />} />
            <Route path="/worklist/filter" element={<WorklistFilter />} />
            
            {/* Request routes */}
            <Route path="/requests" element={<RequestsList />} />
            <Route path="/raise-request" element={<RaiseRequest />} />
            <Route path="/requests/:id" element={<AssignEmployee />} />
            <Route path="/requests/:id/assign" element={<AssignEmployee />} />
            
            {/* Dashboard */}
            <Route path="/dashboard" element={<JobDashboard />} />
            <Route path="/job-dashboard" element={<JobDashboard />} />
            
            {/* Employee routes */}
            <Route path="/employees" element={<EmployeeProfiles />} />
            
            {/* Placeholder routes for sidebar navigation */}
            <Route path="/new-chat" element={<PlaceholderPage title="New Chat" />} />
            <Route path="/marketplace" element={<PlaceholderPage title="Marketplace" />} />
            <Route path="/projects" element={<PlaceholderPage title="Projects" />} />
            <Route path="/projects/new" element={<PlaceholderPage title="Create Project" />} />
            <Route path="/favorites" element={<PlaceholderPage title="Favorites" />} />
            <Route path="/archives" element={<PlaceholderPage title="Archives" />} />
            <Route path="/reports" element={<PlaceholderPage title="Reports" />} />
            <Route path="/settings" element={<PlaceholderPage title="Settings" />} />
            
            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/worklist" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

function PlaceholderPage({ title }: { title: string }) {
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{title}</h1>
        <p className="page-subtitle">This page is coming soon</p>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="empty-state">
            <div className="empty-state-title">{title}</div>
            <div className="empty-state-description">
              This feature is not yet implemented. Please check back later.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
