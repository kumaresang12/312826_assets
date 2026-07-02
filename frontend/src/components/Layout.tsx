import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === '/dashboard') {
      return location.pathname === '/' || location.pathname === '/dashboard';
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Migration Manager</h1>
        </div>
        <nav className="sidebar-nav">
          <Link to="/dashboard" className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}>
            Dashboard
          </Link>
          <Link to="/components" className={`nav-link ${isActive('/components') ? 'active' : ''}`}>
            Components
          </Link>
          <Link to="/tests" className={`nav-link ${isActive('/tests') ? 'active' : ''}`}>
            Tests
          </Link>
          <Link to="/executions" className={`nav-link ${isActive('/executions') ? 'active' : ''}`}>
            Executions
          </Link>
        </nav>
      </div>
      <div className="main-content">
        {children}
      </div>
    </div>
  );
}