import React from 'react';
import { Link, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  return (
    <div className="app-layout">
      <nav className="sidebar">
        <div className="logo">Support Hub</div>
        <ul className="nav-links">
          <li>
            <Link 
              to="/dashboard" 
              className={`nav-link ${location.pathname === '/dashboard' ? 'active' : ''}`}
            >
              Dashboard
            </Link>
          </li>
          <li>
            <Link 
              to="/tickets" 
              className={`nav-link ${location.pathname === '/tickets' ? 'active' : ''}`}
            >
              Tickets
            </Link>
          </li>
          <li>
            <Link 
              to="/agents" 
              className={`nav-link ${location.pathname === '/agents' ? 'active' : ''}`}
            >
              Agents
            </Link>
          </li>
          <li>
            <Link 
              to="/customers" 
              className={`nav-link ${location.pathname === '/customers' ? 'active' : ''}`}
            >
              Customers
            </Link>
          </li>
        </ul>
      </nav>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}