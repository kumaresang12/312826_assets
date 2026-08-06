import React from 'react';
import { Link, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/':
      case '/dashboard':
        return 'Dashboard';
      case '/requests':
        return 'Travel Requests';
      case '/approvals':
        return 'Approvals';
      case '/bookings':
        return 'Bookings';
      default:
        if (location.pathname.startsWith('/requests/')) return 'Travel Request Details';
        if (location.pathname.startsWith('/approvals/')) return 'Approval Details';
        if (location.pathname.startsWith('/bookings/')) return 'Booking Details';
        return 'Travel Management';
    }
  };

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Travel Manager</h1>
        </div>
        <nav className="sidebar-nav">
          <Link 
            to="/dashboard" 
            className={`nav-link ${location.pathname === '/dashboard' || location.pathname === '/' ? 'active' : ''}`}
          >
            Dashboard
          </Link>
          <Link 
            to="/requests" 
            className={`nav-link ${location.pathname.startsWith('/requests') ? 'active' : ''}`}
          >
            Travel Requests
          </Link>
          <Link 
            to="/approvals" 
            className={`nav-link ${location.pathname.startsWith('/approvals') ? 'active' : ''}`}
          >
            Approvals
          </Link>
          <Link 
            to="/bookings" 
            className={`nav-link ${location.pathname.startsWith('/bookings') ? 'active' : ''}`}
          >
            Bookings
          </Link>
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h2 className="topbar-title">{getPageTitle()}</h2>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  );
}

export default Layout;