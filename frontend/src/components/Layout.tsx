import { NavLink, useNavigate } from 'react-router-dom';
import { useContext, useState } from 'react';
import { AuthContext } from '../App';
import { logout_student } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const { student, setStudent } = useContext(AuthContext);
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout_student();
      setStudent(null);
      navigate('/login');
    } catch {
      setStudent(null);
      navigate('/login');
    }
  };

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">🎓 Student Portal</div>
        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span className="nav-link-icon">🏠</span>
            Dashboard
          </NavLink>
          <NavLink to="/profile" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span className="nav-link-icon">👤</span>
            Profile
          </NavLink>
          <NavLink to="/security" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span className="nav-link-icon">🔒</span>
            Security
          </NavLink>
        </nav>
        <div className="sidebar-footer">
          <div style={{ marginBottom: '0.75rem', fontSize: '0.875rem' }}>
            <strong>{student?.first_name} {student?.last_name}</strong>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{student?.email}</div>
          </div>
          <button className="logout-btn" onClick={handleLogout} disabled={loggingOut}>
            {loggingOut ? 'Logging out...' : '🚪 Logout'}
          </button>
        </div>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}