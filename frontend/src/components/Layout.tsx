import { NavLink, useNavigate } from 'react-router-dom';
import { logout_user } from '../api-client';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const handleLogout = async () => {
    const token = localStorage.getItem('session_token');
    if (token) {
      try {
        await logout_user({ session_token: token });
      } catch { /* ignore */ }
    }
    localStorage.removeItem('session_token');
    localStorage.removeItem('user_id');
    localStorage.removeItem('profile_id');
    navigate('/login');
  };
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <h1>Neo Student</h1>
        </div>
        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            📊 Dashboard
          </NavLink>
          <NavLink to="/students" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            👥 Students
          </NavLink>
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <span className="topbar-title">Student Onboarding Portal</span>
          <button className="logout-btn" onClick={handleLogout}>
            🚪 Logout
          </button>
        </header>
        <div className="page-content">
          {children}
        </div>
      </main>
    </div>
  );
}