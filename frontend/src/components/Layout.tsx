import { useLocation, Link, useNavigate } from 'react-router-dom';
import React from 'react';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    navigate('/admin/login');
  };

  return (
    <div className="layout">
      <div className="sidebar">
        <div style={{ padding: '1rem', borderBottom: '1px solid var(--border)', marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: '600' }}>Student Admin</h2>
        </div>
        <ul className="sidebar-nav">
          <li>
            <Link 
              to="/admin/dashboard" 
              className={location.pathname === '/admin/dashboard' ? 'active' : ''}
            >
              Dashboard
            </Link>
          </li>
          <li>
            <Link 
              to="/admin/submissions" 
              className={location.pathname === '/admin/submissions' ? 'active' : ''}
            >
              Submissions
            </Link>
          </li>
          <li>
            <button 
              onClick={handleLogout}
              style={{ 
                width: '100%', 
                textAlign: 'left', 
                background: 'none', 
                border: 'none', 
                padding: '0.75rem 1rem',
                cursor: 'pointer',
                color: 'var(--text)'
              }}
            >
              Logout
            </button>
          </li>
        </ul>
      </div>
      <div className="main-content">
        {children}
      </div>
    </div>
  );
}