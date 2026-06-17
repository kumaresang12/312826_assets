import React from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { logout } from '../api-client';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const role = localStorage.getItem('role') || 'employee';
  const canViewEmployees = role === 'manager' || role === 'hr_admin' || role === 'system_admin';
  const handleLogout = async () => {
    try {
      await logout();
    } catch {
    } finally {
      localStorage.removeItem('access_token');
      localStorage.removeItem('employee_id');
      localStorage.removeItem('role');
      navigate('/login');
    }
  };
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>Attendance</h2>
        </div>
        <nav className="sidebar-nav">
          <NavLink to="/" className={location.pathname === '/' ? 'active' : ''}>
            📊 Dashboard
          </NavLink>
          <NavLink to="/attendance" className={location.pathname === '/attendance' ? 'active' : ''}>
            📅 Attendance
          </NavLink>
          <NavLink to="/corrections" className={location.pathname === '/corrections' ? 'active' : ''}>
            ✏️ Corrections
          </NavLink>
          {canViewEmployees && (
            <NavLink to="/employees" className={location.pathname === '/employees' ? 'active' : ''}>
              👥 Employees
            </NavLink>
          )}
          {canViewEmployees && (
            <NavLink to="/departments" className={location.pathname === '/departments' ? 'active' : ''}>
              🏢 Departments
            </NavLink>
          )}
        </nav>
        <div className="sidebar-footer">
          <button className="btn btn-secondary" onClick={handleLogout} style={{ width: '100%' }}>
            🚪 Logout
          </button>
        </div>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}