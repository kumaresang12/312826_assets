import React from 'react';
import { Link, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navLinks = [
    { path: '/courses', label: 'Courses' },
    { path: '/modules', label: 'Modules' },
    { path: '/lessons', label: 'Lessons' },
    { path: '/users', label: 'Users' },
  ];

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">LMS Admin</h1>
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
        </nav>
      </aside>
      <div className="main-content">
        <header className="topbar">
          <h2>Learning Management System</h2>
        </header>
        <main className="page">
          {children}
        </main>
      </div>
    </div>
  );
}

export default Layout;