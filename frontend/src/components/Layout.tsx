import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../App';
import { logout_user } from '../api-client';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const handleLogout = async () => {
    try {
      await logout_user();
    } catch (e) {
      console.error(e);
    }
    logout();
    navigate('/login');
  };
  const isAdmin = user?.role === 'ADMIN';
  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/profile') return 'My Profile';
    if (path === '/profile/status') return 'Profile Status';
    if (path === '/admin/dashboard') return 'Dashboard';
    if (path === '/admin/profiles') return 'Profile Reviews';
    if (path.startsWith('/admin/profiles/')) return 'Profile Details';
    if (path === '/admin/audit-logs') return 'Audit Logs';
    return 'Student Onboarding';
  };
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">Student Portal</div>
        <nav className="sidebar-nav">
          {isAdmin ? (
            <>
              <NavLink to="/admin/dashboard" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                📊 Dashboard
              </NavLink>
              <NavLink to="/admin/profiles" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                👥 Profiles
              </NavLink>
              <NavLink to="/admin/audit-logs" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                📋 Audit Logs
              </NavLink>
            </>
          ) : (
            <>
              <NavLink to="/profile" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                👤 My Profile
              </NavLink>
              <NavLink to="/profile/status" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                📄 Status
              </NavLink>
            </>
          )}
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">{getPageTitle()}</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
              {user?.email}
            </span>
            <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}