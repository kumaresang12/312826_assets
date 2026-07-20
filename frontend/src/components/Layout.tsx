import React from 'react';
import { Link, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const isActive = (path: string) => {
    return location.pathname.startsWith(path);
  };

  const getPageTitle = () => {
    if (location.pathname.startsWith('/patients')) return 'Patients';
    if (location.pathname.startsWith('/appointments')) return 'Appointments';
    if (location.pathname.startsWith('/staff')) return 'Staff';
    if (location.pathname.startsWith('/lab-results')) return 'Lab Results';
    return 'Hospital Management';
  };

  return (
    <div className="app-layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Hospital System</h1>
        </div>
        <nav className="sidebar-nav">
          <Link 
            to="/patients" 
            className={`nav-link ${isActive('/patients') ? 'active' : ''}`}
          >
            Patients
          </Link>
          <Link 
            to="/appointments" 
            className={`nav-link ${isActive('/appointments') ? 'active' : ''}`}
          >
            Appointments
          </Link>
          <Link 
            to="/staff" 
            className={`nav-link ${isActive('/staff') ? 'active' : ''}`}
          >
            Staff
          </Link>
          <Link 
            to="/lab-results" 
            className={`nav-link ${isActive('/lab-results') ? 'active' : ''}`}
          >
            Lab Results
          </Link>
        </nav>
      </div>
      
      <div className="main-content">
        <div className="topbar">
          <h2 className="topbar-title">{getPageTitle()}</h2>
        </div>
        
        <div className="page-container">
          {children}
        </div>
      </div>
    </div>
  );
}