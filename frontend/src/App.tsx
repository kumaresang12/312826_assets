import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import ProjectsList from './components/ProjectsList';
import ProjectForm from './components/ProjectForm';
import UsersList from './components/UsersList';
import UserForm from './components/UserForm';

export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

  return (
    <BrowserRouter basename={basename}>
      <div className="app-layout">
        <Sidebar />
        <Routes>
          {/* Projects Routes */}
          <Route path="/" element={<ProjectsList />} />
          <Route path="/projects" element={<Navigate to="/" replace />} />
          <Route path="/projects/new" element={<ProjectForm />} />
          <Route path="/projects/:id/edit" element={<ProjectForm />} />

          {/* Users Routes */}
          <Route path="/users" element={<UsersList />} />
          <Route path="/users/new" element={<UserForm />} />
          <Route path="/users/:id/edit" element={<UserForm />} />

          {/* Placeholder routes for Dashboard and Settings */}
          <Route
            path="/dashboard"
            element={
              <div className="main-content">
                <div className="page-header">
                  <h1 className="page-title">Dashboard</h1>
                </div>
                <div className="empty-state">
                  <h2 className="empty-state-title">Coming Soon</h2>
                  <p className="empty-state-message">
                    The dashboard feature is under development.
                  </p>
                </div>
              </div>
            }
          />
          <Route
            path="/settings"
            element={
              <div className="main-content">
                <div className="page-header">
                  <h1 className="page-title">Settings</h1>
                </div>
                <div className="empty-state">
                  <h2 className="empty-state-title">Coming Soon</h2>
                  <p className="empty-state-message">
                    The settings feature is under development.
                  </p>
                </div>
              </div>
            }
          />

          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
