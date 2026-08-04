import { Link, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="layout">
      <nav className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Expense Manager</h1>
        </div>
        <Link
          to="/dashboard"
          className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}
        >
          Dashboard
        </Link>
        <Link
          to="/expenses"
          className={`nav-link ${isActive('/expenses') ? 'active' : ''}`}
        >
          My Expenses
        </Link>
        <Link
          to="/approvals"
          className={`nav-link ${isActive('/approvals') ? 'active' : ''}`}
        >
          Approvals
        </Link>
        <Link
          to="/reports"
          className={`nav-link ${isActive('/reports') ? 'active' : ''}`}
        >
          Reports
        </Link>
      </nav>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}