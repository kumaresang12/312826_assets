import { NavLink, useNavigate } from 'react-router-dom';
import type { ReactNode } from 'react';
interface LayoutProps {
  children: ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const employee = JSON.parse(localStorage.getItem('employee') || '{}');
  const role = employee.role || 'employee';
  const isManager = ['manager', 'hr_admin', 'system_admin'].includes(role);
  const isAdmin = ['hr_admin', 'system_admin'].includes(role);
  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('employee');
    navigate('/login');
  };
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">⏰ Attendance</div>
        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            📊 Dashboard
          </NavLink>
          <NavLink to="/my-records" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            📋 My Records
          </NavLink>
          {isManager && (
            <NavLink to="/team" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              👥 Team
            </NavLink>
          )}
          <NavLink to="/corrections" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            ✏️ Corrections
          </NavLink>
          {isAdmin && (
            <>
              <NavLink to="/employees" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                👤 Employees
              </NavLink>
              <NavLink to="/departments" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                🏢 Departments
              </NavLink>
            </>
          )}
          <button onClick={handleLogout} className="nav-link" style={{ border: 'none', background: 'none', width: '100%', textAlign: 'left', cursor: 'pointer' }}>
            🚪 Logout
          </button>
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}