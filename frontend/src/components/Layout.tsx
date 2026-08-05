import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import type { UserResponse, Role } from '../types';

export default function Layout() {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserResponse | null>(null);
  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (stored) {
      setUser(JSON.parse(stored));
    } else {
      navigate('/login');
    }
  }, [navigate]);
  const hasRole = (roles: Role[]): boolean => {
    if (!user) return false;
    return user.roles.some(r => roles.includes(r));
  };
  const handleLogout = () => {
    navigate('/logout');
  };
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">Software Requests</div>
        <nav className="sidebar-nav">
          <NavLink to="/requests" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            📋 My Requests
          </NavLink>
          {hasRole(['APPROVER_L1', 'APPROVER_L2']) && (
            <NavLink to="/approvals" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              ✅ Approval Queue
            </NavLink>
          )}
          {hasRole(['AUDITOR', 'ADMIN']) && (
            <NavLink to="/admin/users" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              👥 Users
            </NavLink>
          )}
          {hasRole(['ADMIN']) && (
            <NavLink to="/admin/rules" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              ⚙️ Rules
            </NavLink>
          )}
        </nav>
      </aside>
      <div className="main-content">
        <header className="topbar">
          <div className="topbar-title">Software Installation Request System</div>
          <div className="topbar-user">
            <span>{user?.full_name || user?.username}</span>
            <button className="btn btn-secondary btn-sm" onClick={handleLogout}>Logout</button>
          </div>
        </header>
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}