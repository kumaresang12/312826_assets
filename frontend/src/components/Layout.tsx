import React from 'react';
import { Link, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const isActive = (path: string) => location.pathname.startsWith(path);

  return (
    <div className="app">
      <aside className="sidebar">
        <h1 className="sidebar-title">Loan Platform</h1>
        <nav>
          <ul className="sidebar-nav">
            <li>
              <Link 
                to="/applications" 
                className={isActive('/applications') ? 'active' : ''}
              >
                Applications
              </Link>
            </li>
            <li>
              <Link 
                to="/loans" 
                className={isActive('/loans') ? 'active' : ''}
              >
                Loans
              </Link>
            </li>
          </ul>
        </nav>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}