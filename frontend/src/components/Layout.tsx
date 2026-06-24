import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../App';
import { useState, useEffect } from 'react';
import { logout_member, get_notifications } from '../api-client';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  useEffect(() => {
    const loadUnread = async () => {
      try {
        const data = await get_notifications({ page_size: 1 });
        setUnreadCount(data.unread_count);
      } catch {
        setUnreadCount(0);
      }
    };
    loadUnread();
  }, [location.pathname]);
  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout_member();
    } catch {
    } finally {
      logout();
      navigate('/login');
    }
  };
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">📚 Library Portal</div>
        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            🏠 Dashboard
          </NavLink>
          <NavLink to="/borrowings" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            📖 My Borrowings
          </NavLink>
          <NavLink to="/notifications" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            🔔 Notifications {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
          </NavLink>
          <NavLink to="/profile" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            👤 My Profile
          </NavLink>
        </nav>
      </aside>
      <div className="main-content">
        <header className="header">
          <button className="header-btn" onClick={() => navigate('/notifications')} title="Notifications">
            🔔
            {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
          </button>
          <button className="btn btn-secondary btn-sm" onClick={handleLogout} disabled={loggingOut}>
            {loggingOut ? 'Logging out...' : 'Logout'}
          </button>
        </header>
        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}