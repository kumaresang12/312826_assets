import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  return (
    <div className="layout">
      <nav className="sidebar">
        <h1 className="sidebar-title">LoanManager</h1>
        <NavLink to="/dashboard" className={`nav-link ${location.pathname === '/dashboard' ? 'active' : ''}`}>
          Dashboard
        </NavLink>
        <NavLink to="/customers" className={`nav-link ${location.pathname.startsWith('/customers') ? 'active' : ''}`}>
          Customers
        </NavLink>
        <NavLink to="/applications" className={`nav-link ${location.pathname.startsWith('/applications') ? 'active' : ''}`}>
          Applications
        </NavLink>
        <NavLink to="/loans" className={`nav-link ${location.pathname.startsWith('/loans') ? 'active' : ''}`}>
          Loans
        </NavLink>
      </nav>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}