import { Link, useLocation, useNavigate } from 'react-router-dom';
import { logout } from '../api-client';
import React, { useState } from 'react';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    if (!window.confirm('Are you sure you want to logout?')) return;
    setLoading(true);
    try {
      await logout();
      localStorage.removeItem('token');
      localStorage.removeItem('student_id');
      navigate('/');
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-title">Parent Portal</div>
        <nav>
          <Link to="/dashboard" className={`nav-item ${location.pathname === '/dashboard' ? 'active' : ''}`}>
            Dashboard
          </Link>
          <Link to="/summary" className={`nav-item ${location.pathname === '/summary' ? 'active' : ''}`}>
            Summary
          </Link>
          <Link to="/trends" className={`nav-item ${location.pathname === '/trends' ? 'active' : ''}`}>
            Trends
          </Link>
          <Link to="/reports" className={`nav-item ${location.pathname === '/reports' ? 'active' : ''}`}>
            Reports
          </Link>
          <Link to="/notifications" className={`nav-item ${location.pathname === '/notifications' ? 'active' : ''}`}>
            Notifications
          </Link>
          <Link to="/admin/imports" className={`nav-item ${location.pathname === '/admin/imports' ? 'active' : ''}`}>
            Imports
          </Link>
          <button onClick={handleLogout} disabled={loading} className="nav-item" style={{ background: 'none', border: 'none', width: '100%', textAlign: 'left', cursor: 'pointer' }}>
            {loading ? 'Logging out...' : 'Logout'}
          </button>
        </nav>
      </div>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}