import React from 'react';
import { Link, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation();

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Claims Portal</h1>
        </div>
        <nav>
          <ul className="nav-list">
            <li className="nav-item">
              <Link 
                to="/claims" 
                className={`nav-link ${location.pathname.startsWith('/claims') ? 'active' : ''}`}
              >
                Claims
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                to="/policies" 
                className={`nav-link ${location.pathname.startsWith('/policies') ? 'active' : ''}`}
              >
                Policies
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                to="/audit" 
                className={`nav-link ${location.pathname === '/audit' ? 'active' : ''}`}
              >
                Audit Trail
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}

export default Layout;