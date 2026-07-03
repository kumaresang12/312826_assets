import React from 'react';
import { useLocation, Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const isActive = (path: string) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Migration Tracker</h1>
        </div>
        <nav className="nav-menu">
          <Link to="/dashboard" className={`nav-item ${isActive('/dashboard') ? 'active' : ''}`}>
            Dashboard
          </Link>
          <Link to="/phases" className={`nav-item ${isActive('/phases') ? 'active' : ''}`}>
            Phases
          </Link>
          <Link to="/components" className={`nav-item ${isActive('/components') ? 'active' : ''}`}>
            Components
          </Link>
          <Link to="/team" className={`nav-item ${isActive('/team') ? 'active' : ''}`}>
            Team
          </Link>
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <div className="page-title">Angular to React Migration</div>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  );
}

export default Layout;