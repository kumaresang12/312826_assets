/**
 * Sidebar navigation component
 */
import { Link, useLocation } from 'react-router-dom';
import { LayoutGrid, Users } from 'lucide-react';

export function Sidebar() {
  const location = useLocation();
  const currentPath = location.pathname;

  const isProjectsActive = currentPath === '/' || currentPath.startsWith('/projects');
  const isUsersActive = currentPath.startsWith('/users');

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">P</div>
        <span className="sidebar-brand">Planify</span>
      </div>

      <div className="sidebar-section">
        <div className="sidebar-section-label">MENU</div>
      </div>

      <nav className="sidebar-nav">
        <Link
          to="/"
          className={`sidebar-nav-item ${isProjectsActive ? 'active' : ''}`}
        >
          <span className="sidebar-nav-icon">
            <LayoutGrid size={14} />
          </span>
          Projects
        </Link>
        <Link
          to="/users"
          className={`sidebar-nav-item ${isUsersActive ? 'active' : ''}`}
        >
          <span className="sidebar-nav-icon">
            <Users size={14} />
          </span>
          Users
        </Link>
      </nav>

      <div className="sidebar-section">
        <div className="sidebar-section-label">WORKSPACE</div>
      </div>

      <div className="sidebar-spacer" />

      <div className="sidebar-footer">
        <div
          className="avatar avatar-md"
          style={{ backgroundColor: '#818CF8' }}
        >
          YO
        </div>
        <div className="sidebar-user-info">
          <div className="sidebar-user-name">You</div>
          <div className="sidebar-user-email">you@acme.com</div>
        </div>
        <span className="sidebar-menu-button">⋮</span>
      </div>
    </aside>
  );
}
