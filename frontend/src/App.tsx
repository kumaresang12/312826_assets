import { Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import ProjectsList from './components/ProjectsList';
import ProjectForm from './components/ProjectForm';
import UsersList from './components/UsersList';
import UserForm from './components/UserForm';

function DashboardPlaceholder() {
  return (
    <div className="page-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="empty-state">
        <div className="empty-state-icon">📊</div>
        <div className="empty-state-message">Dashboard coming soon</div>
      </div>
    </div>
  );
}

function SettingsPlaceholder() {
  return (
    <div className="page-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="empty-state">
        <div className="empty-state-icon">⚙️</div>
        <div className="empty-state-message">Settings coming soon</div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <Routes>
          {/* Projects routes */}
          <Route path="/" element={<ProjectsList />} />
          <Route path="/projects" element={<ProjectsList />} />
          <Route path="/projects/new" element={<ProjectForm />} />
          <Route path="/projects/:id/edit" element={<ProjectForm />} />
          
          {/* Users routes */}
          <Route path="/users" element={<UsersList />} />
          <Route path="/users/new" element={<UserForm />} />
          <Route path="/users/:id/edit" element={<UserForm />} />
          
          {/* Placeholder routes */}
          <Route path="/dashboard" element={<DashboardPlaceholder />} />
          <Route path="/settings" element={<SettingsPlaceholder />} />
        </Routes>
      </main>
    </div>
  );
}
