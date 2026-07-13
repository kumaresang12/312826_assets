import { useLocation, Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === '/dashboard') return location.pathname === '/' || location.pathname === '/dashboard';
    return location.pathname.startsWith(path);
  };

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-title">
          Recruitment Pipeline
        </div>
        <nav>
          <Link to="/dashboard" className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}>
            Dashboard
          </Link>
          <Link to="/candidates" className={`nav-link ${isActive('/candidates') ? 'active' : ''}`}>
            Candidates
          </Link>
          <Link to="/positions" className={`nav-link ${isActive('/positions') ? 'active' : ''}`}>
            Positions
          </Link>
          <Link to="/interviews" className={`nav-link ${isActive('/interviews') ? 'active' : ''}`}>
            Interviews
          </Link>
        </nav>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}