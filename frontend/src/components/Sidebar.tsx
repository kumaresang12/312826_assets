import { Link, useLocation } from 'react-router-dom';

export default function Sidebar() {
  const location = useLocation();
  const currentPath = location.pathname;

  const isActive = (path: string) => {
    if (path === '/') {
      return currentPath === '/' || currentPath.startsWith('/projects');
    }
    return currentPath.startsWith(path);
  };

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
            to="/"
            className={`sidebar-nav-item ${isActive('/') ? 'active' : ''}`}
          >
            <span className="nav-icon">▢</span>
            <span>Projects</span>
          </Link>
          <Link
            to="/users"
            className={`sidebar-nav-item ${isActive('/users') ? 'active' : ''}`}
          >
            <span className="nav-icon">👤</span>
            <span>Users</span>
          </Link>
        </nav>
      </div>

      <div className="sidebar-section">
        <div className="sidebar-section-label">WORKSPACE</div>
        <nav className="sidebar-nav">
          <Link
            to="/dashboard"
            className={`sidebar-nav-item ${isActive('/dashboard') ? 'active' : ''}`}
          >
            <span className="nav-icon">⊞</span>
            <span>Dashboard</span>
          </Link>
          <Link
            to="/settings"
            className={`sidebar-nav-item ${isActive('/settings') ? 'active' : ''}`}
          >
            <span className="nav-icon">⚙</span>
            <span>Settings</span>
          </Link>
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
