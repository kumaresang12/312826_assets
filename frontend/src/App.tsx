import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { LayoutGrid, Users } from 'lucide-react';
import ProjectsPage from './components/ProjectsPage';
import UsersPage from './components/UsersPage';
import ProjectFormPage from './components/ProjectFormPage';
import UserFormPage from './components/UserFormPage';

// Current user from seed data
const currentUser = {
  initials: 'YO',
  name: 'You',
  email: 'you@acme.com',
  avatarColor: '#FBBF24',
};

function App() {
  const location = useLocation();

  // Check if current path matches
  const isActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/' || location.pathname.startsWith('/projects');
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="app-layout">
      {/* Sidebar - only show on list pages */}
      {!location.pathname.includes('/new') && !location.pathname.includes('/edit') && (
        <aside className="sidebar">
          <div className="sidebar-header">
            <div className="sidebar-logo">P</div>
            <span className="sidebar-title">Planify</span>
          </div>

          <div className="sidebar-section-label">MENU</div>

          <nav className="sidebar-nav">
            <Link
              to="/"
              className={`sidebar-nav-item ${isActive('/') && !isActive('/users') ? 'active' : ''}`}
            >
              <LayoutGrid size={14} className="nav-icon" />
              Projects
            </Link>
            <Link
              to="/users"
              className={`sidebar-nav-item ${isActive('/users') ? 'active' : ''}`}
            >
              <Users size={14} className="nav-icon" />
              Users
            </Link>
          </nav>

          <div className="sidebar-section-label">WORKSPACE</div>

          <div className="sidebar-footer">
            <div
              className="user-avatar"
              style={{ backgroundColor: currentUser.avatarColor }}
            >
              {currentUser.initials}
            </div>
            <div className="user-info">
              <div className="user-name">{currentUser.name}</div>
              <div className="user-email">{currentUser.email}</div>
            </div>
            <button className="user-menu-btn">⋮</button>
          </div>
        </aside>
      )}

      {/* Main Content */}
      <main className="main-content">
        <Routes>
          <Route path="/" element={<ProjectsPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/new" element={<ProjectFormPage />} />
          <Route path="/projects/:id/edit" element={<ProjectFormPage />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/users/new" element={<UserFormPage />} />
          <Route path="/users/:id/edit" element={<UserFormPage />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
