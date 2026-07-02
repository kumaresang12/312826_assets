import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { logout_teacher } from '../api-client';
export default function Layout() {
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout_teacher();
    } catch {
    } finally {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      navigate('/login');
    }
  };
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">📋 Attendance</div>
        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            📊 Dashboard
          </NavLink>
          <NavLink to="/classes" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            📚 Classes
          </NavLink>
        </nav>
      </aside>
      <div className="main-content">
        <header className="topbar">
          <span className="topbar-title">Attendance Management</span>
          <div className="user-menu">
            <button className="user-btn" onClick={() => setDropdownOpen(!dropdownOpen)}>
              👤 Teacher ▾
            </button>
            <div className={`user-dropdown ${dropdownOpen ? 'show' : ''}`}>
              <button onClick={handleLogout} disabled={loggingOut}>
                {loggingOut ? 'Logging out...' : 'Logout'}
              </button>
            </div>
          </div>
        </header>
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}