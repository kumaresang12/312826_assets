import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    navigate('/logout');
  };

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1>School Attendance</h1>
        </div>
        <nav>
          <Link 
            to="/dashboard" 
            className={`nav-link ${location.pathname === '/dashboard' ? 'active' : ''}`}
          >
            Dashboard
          </Link>
          <Link 
            to="/classes" 
            className={`nav-link ${location.pathname.startsWith('/classes') ? 'active' : ''}`}
          >
            Classes
          </Link>
          <Link 
            to="/attendance/records" 
            className={`nav-link ${location.pathname.startsWith('/attendance') ? 'active' : ''}`}
          >
            Attendance
          </Link>
          <Link 
            to="/reports/daily-summary" 
            className={`nav-link ${location.pathname.startsWith('/reports') ? 'active' : ''}`}
          >
            Reports
          </Link>
          <button onClick={handleLogout} className="nav-link">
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