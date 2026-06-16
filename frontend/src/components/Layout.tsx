import { useContext, useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../App';
import { logout } from '../api-client';
export default function Layout() {
  const { user, setUser } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const handleLogout = async () => {
    try {
      const refreshToken = localStorage.getItem('refresh_token');
      if (refreshToken) await logout({ refresh_token: refreshToken });
    } catch {
    } finally {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      setUser(null);
      navigate('/login');
    }
  };
  const showToast = (type: string, message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };
  const getInitials = () => {
    if (!user) return 'U';
    return `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`.toUpperCase() || 'U';
  };
  const isAdmin = user?.role?.name?.toLowerCase() === 'admin' || user?.permissions?.includes('users:manage');
  const getPageTitle = () => {
    const path = location.pathname;
    if (path.startsWith('/dashboard')) return 'Dashboard';
    if (path.startsWith('/profile/change-password')) return 'Change Password';
    if (path.startsWith('/profile/sessions')) return 'Active Sessions';
    if (path.startsWith('/profile')) return 'Profile';
    if (path.startsWith('/users')) return 'Users';
    if (path.startsWith('/roles')) return 'Roles';
    if (path.startsWith('/permissions')) return 'Permissions';
    if (path.startsWith('/sessions')) return 'Sessions';
    return 'Dashboard';
  };
  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="logo-icon">🔐</div>
            <span>AuthHub</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Main</div>
            <NavLink to="/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">📊</span>Dashboard
            </NavLink>
            <NavLink to="/profile" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">👤</span>Profile
            </NavLink>
          </div>
          {isAdmin && (
            <div className="nav-section">
              <div className="nav-section-title">Administration</div>
              <NavLink to="/users" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <span className="nav-icon">👥</span>Users
              </NavLink>
              <NavLink to="/roles" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <span className="nav-icon">🛡️</span>Roles
              </NavLink>
              <NavLink to="/permissions" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <span className="nav-icon">🔑</span>Permissions
              </NavLink>
            </div>
          )}
          <div className="nav-section">
            <div className="nav-section-title">Security</div>
            <NavLink to="/profile/sessions" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">🖥️</span>Sessions
            </NavLink>
          </div>
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">{getPageTitle()}</h1>
          <div className="topbar-actions">
            <div className="user-dropdown" onClick={() => setDropdownOpen(!dropdownOpen)}>
              <div className="user-avatar">{getInitials()}</div>
              <div className="user-info">
                <span className="user-name">{user?.first_name} {user?.last_name}</span>
                <span className="user-role">{user?.role?.name || 'User'}</span>
              </div>
              {dropdownOpen && (
                <div className="dropdown-menu">
                  <NavLink to="/profile" className="dropdown-item" onClick={() => setDropdownOpen(false)}>
                    👤 Profile
                  </NavLink>
                  <NavLink to="/profile/change-password" className="dropdown-item" onClick={() => setDropdownOpen(false)}>
                    🔒 Change Password
                  </NavLink>
                  <NavLink to="/profile/sessions" className="dropdown-item" onClick={() => setDropdownOpen(false)}>
                    🖥️ Sessions
                  </NavLink>
                  <div className="dropdown-divider" />
                  <button className="dropdown-item danger" onClick={handleLogout}>
                    🚪 Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <div className="page-content">
          <Outlet context={{ showToast }} />
        </div>
      </main>
      {toast && (
        <div className="toast-container">
          <div className={`toast toast-${toast.type}`}>{toast.message}</div>
        </div>
      )}
    </div>
  );
}