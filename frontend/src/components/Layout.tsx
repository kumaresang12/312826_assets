import React from 'react';
import { Link, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <h1 className="sidebar-title">Expense Manager</h1>
        <nav>
          <ul className="sidebar-nav">
            <li>
              <Link
                to="/expenses"
                className={isActive('/expenses') ? 'active' : ''}
              >
                My Expenses
              </Link>
            </li>
            <li>
              <Link
                to="/submit"
                className={isActive('/submit') ? 'active' : ''}
              >
                Submit Expense
              </Link>
            </li>
            <li>
              <Link
                to="/approve"
                className={isActive('/approve') ? 'active' : ''}
              >
                Approvals
              </Link>
            </li>
            <li>
              <Link
                to="/receipts"
                className={isActive('/receipts') ? 'active' : ''}
              >
                Receipts
              </Link>
            </li>
            <li>
              <Link
                to="/users"
                className={isActive('/users') ? 'active' : ''}
              >
                Users
              </Link>
            </li>
            <li>
              <Link
                to="/summary"
                className={isActive('/summary') ? 'active' : ''}
              >
                Reports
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

export default Layout;