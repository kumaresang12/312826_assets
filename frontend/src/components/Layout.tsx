import { Link, useLocation } from 'react-router-dom';
import { logout_user } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  
  const handleLogout = async () => {
    try {
      await logout_user();
      window.location.href = '/login';
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">School Attendance</h1>
        </div>
        <nav className="sidebar-nav">
          <Link 
            to="/dashboard" 
            className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}
          >
            Dashboard
          </Link>
          <Link 
            to="/attendance" 
            className={`nav-link ${isActive('/attendance') ? 'active' : ''}`}
          >
            Mark Attendance
          </Link>
          <Link 
            to="/reports" 
            className={`nav-link ${isActive('/reports') ? 'active' : ''}`}
          >
            Reports
          </Link>
          <Link 
            to="/students" 
            className={`nav-link ${isActive('/students') ? 'active' : ''}`}
          >
            Students
          </Link>
          <Link 
            to="/classes" 
            className={`nav-link ${isActive('/classes') ? 'active' : ''}`}
          >
            Classes
          </Link>
          <Link 
            to="/teachers" 
            className={`nav-link ${isActive('/teachers') ? 'active' : ''}`}
          >
            Teachers
          </Link>
          <button 
            onClick={handleLogout}
            className="nav-link"
            style={{ background: 'none', border: 'none', width: '100%', textAlign: 'left' }}
          >
            Logout
          </button>
        </nav>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}