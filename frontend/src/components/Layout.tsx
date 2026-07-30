import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { logout } from '../api-client';
import type { UserResponse } from '../types';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const userStr = localStorage.getItem('user');
  const user: UserResponse | null = userStr ? JSON.parse(userStr) : null;
  const isAdmin = user?.role === 'admin';
  const handleLogout = async () => {
    try { await logout(); } catch {}
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    navigate('/login');
  };
  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/dashboard') return 'Dashboard';
    if (path.startsWith('/patients')) return 'Patients';
    if (path.startsWith('/users')) return 'Users';
    if (path === '/audit-logs') return 'Audit Logs';
    if (path === '/change-password') return 'Change Password';
    return 'Hospital Management';
  };
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">🏥 Efa Hospital</div>
        </div>
        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span className="nav-icon">📊</span> Dashboard
          </NavLink>
          <NavLink to="/patients" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span className="nav-icon">👥</span> Patients
          </NavLink>
          {isAdmin && (
            <>
              <NavLink to="/users" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <span className="nav-icon">👤</span> Users
              </NavLink>
              <NavLink to="/audit-logs" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <span className="nav-icon">📋</span> Audit Logs
              </NavLink>
            </>
          )}
        </nav>
      </aside>
      <main className="main-content">
        <header className="header">
          <h1 className="header-title">{getPageTitle()}</h1>
          <div className="header-actions">
            <div className="user-menu">
              <button className="user-btn" onClick={() => setDropdownOpen(!dropdownOpen)}>
                👤 {user?.full_name || 'User'} ▼
              </button>
              <div className={`user-dropdown ${dropdownOpen ? 'open' : ''}`}>
                <button className="dropdown-item" onClick={() => { setDropdownOpen(false); navigate('/change-password'); }}>
                  🔑 Change Password
                </button>
                <button className="dropdown-item danger" onClick={handleLogout}>
                  🚪 Logout
                </button>
              </div>
            </div>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}