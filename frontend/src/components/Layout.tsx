import React from 'react'
import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const handleLogout = () => {
    localStorage.removeItem('token');
    window.location.reload();
  };

  const navLinks = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/attendance', label: 'Mark Attendance' },
    { path: '/students', label: 'Students' },
    { path: '/classes', label: 'Classes' },
    { path: '/reports', label: 'Reports' },
    { path: '/users', label: 'Users' }
  ];

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">School Attendance</h1>
        </div>
        <nav className="sidebar-nav">
          {navLinks.map(link => (
            <Link 
              key={link.path} 
              to={link.path} 
              className={`nav-link ${location.pathname === link.path ? 'active' : ''}`}
            >
              {link.label}
            </Link>
          ))}
          <button onClick={handleLogout} className="nav-link" style={{ border: 'none', background: 'none', width: '100%', textAlign: 'left' }}>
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

export default Layout;