import { useLocation, Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const isActiveRoute = (path: string) => {
    return location.pathname === path;
  };

  return (
    <div className="app-layout">
      <nav className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Student Portal</h1>
        </div>
        <ul className="sidebar-nav">
          <li className="nav-item">
            <Link 
              to="/dashboard" 
              className={`nav-link ${isActiveRoute('/dashboard') ? 'active' : ''}`}
            >
              Dashboard
            </Link>
          </li>
          <li className="nav-item">
            <Link 
              to="/profile" 
              className={`nav-link ${isActiveRoute('/profile') ? 'active' : ''}`}
            >
              Profile
            </Link>
          </li>
          <li className="nav-item">
            <Link 
              to="/audit-logs" 
              className={`nav-link ${isActiveRoute('/audit-logs') ? 'active' : ''}`}
            >
              Audit Logs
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