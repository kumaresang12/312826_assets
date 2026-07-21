import { Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import ProjectsList from './components/ProjectsList';
import UsersList from './components/UsersList';
import CreateEditProject from './components/CreateEditProject';
import AddEditUser from './components/AddEditUser';

function Sidebar() {
  const location = useLocation();
  const isProjectsActive = location.pathname.startsWith('/projects') || location.pathname === '/';
  const isUsersActive = location.pathname.startsWith('/users');

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon">P</div>
        <span className="logo-text">Planify</span>
      </div>

      <div className="sidebar-section">
        <div className="sidebar-section-label">MENU</div>
        <nav className="sidebar-nav">
          <Link
            to="/projects"
            className={`sidebar-link ${isProjectsActive ? 'active' : ''}`}
          >
            <span className="sidebar-link-icon">☷</span>
            Projects
          </Link>
          <Link
            to="/users"
            className={`sidebar-link ${isUsersActive ? 'active' : ''}`}
          >
            <span className="sidebar-link-icon">👤</span>
            Users
          </Link>
        </nav>
      </div>

      <div className="sidebar-section">
        <div className="sidebar-section-label">WORKSPACE</div>
        <nav className="sidebar-nav">
          <a href="#" className="sidebar-link">
            <span className="sidebar-link-icon">⊞</span>
            Dashboard
          </a>
          <a href="#" className="sidebar-link">
            <span className="sidebar-link-icon">⚙</span>
            Settings
          </a>
        </nav>
      </div>

      <div className="sidebar-user">
        <div
          className="sidebar-user-avatar"
          style={{ backgroundColor: '#818CF8' }}
        >
          YO
        </div>
        <div className="sidebar-user-info">
          <div className="sidebar-user-name">You</div>
          <div className="sidebar-user-email">you@acme.com</div>
        </div>
        <span className="sidebar-user-menu">⋮</span>
      </div>
    </aside>
  );
}

function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/projects" replace />} />
      <Route
        path="/projects"
        element={
          <AppLayout>
            <ProjectsList />
          </AppLayout>
        }
      />
      <Route
        path="/projects/new"
        element={<CreateEditProject />}
      />
      <Route
        path="/projects/:id/edit"
        element={<CreateEditProject />}
      />
      <Route
        path="/users"
        element={
          <AppLayout>
            <UsersList />
          </AppLayout>
        }
      />
      <Route
        path="/users/new"
        element={<AddEditUser />}
      />
      <Route
        path="/users/:id/edit"
        element={<AddEditUser />}
      />
    </Routes>
  );
}
