import { Routes, Route, NavLink } from 'react-router-dom';
import { ProjectsPage } from './components/ProjectsPage';
import { UsersPage } from './components/UsersPage';
import { ProjectEditPage } from './components/ProjectEditPage';
import { ProjectCreatePage } from './components/ProjectCreatePage';
import { UserEditPage } from './components/UserEditPage';
import { UserCreatePage } from './components/UserCreatePage';

function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">P</div>
        <span className="sidebar-title">Planify</span>
      </div>
      
      <div className="sidebar-section">
        <div className="sidebar-section-label">MENU</div>
        <nav className="sidebar-nav">
          <NavLink to="/" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <span className="sidebar-link-icon">◫</span>
            Projects
          </NavLink>
          <NavLink to="/users" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <span className="sidebar-link-icon">👤</span>
            Users
          </NavLink>
        </nav>
      </div>
      
      <div className="sidebar-section">
        <div className="sidebar-section-label">WORKSPACE</div>
        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <span className="sidebar-link-icon">⊞</span>
            Dashboard
          </NavLink>
          <NavLink to="/settings" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <span className="sidebar-link-icon">⚙</span>
            Settings
          </NavLink>
        </nav>
      </div>
      
      <div className="sidebar-footer">
        <div className="sidebar-user-avatar" style={{ backgroundColor: '#818CF8' }}>YO</div>
        <div className="sidebar-user-info">
          <div className="sidebar-user-name">You</div>
          <div className="sidebar-user-email">you@acme.com</div>
        </div>
        <span className="sidebar-user-menu">⋮</span>
      </div>
    </aside>
  );
}

function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="page-content" style={{ padding: 24 }}>
      <h2>{title}</h2>
      <p style={{ color: '#6B7280', marginTop: 8 }}>This page is not yet implemented.</p>
    </div>
  );
}

function App() {
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<ProjectsPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/new" element={<ProjectCreatePage />} />
          <Route path="/projects/:id/edit" element={<ProjectEditPage />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/users/new" element={<UserCreatePage />} />
          <Route path="/users/:id/edit" element={<UserEditPage />} />
          <Route path="/dashboard" element={<PlaceholderPage title="Dashboard" />} />
          <Route path="/settings" element={<PlaceholderPage title="Settings" />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
