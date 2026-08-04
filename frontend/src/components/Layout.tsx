import { useLocation, Link } from 'react-router-dom';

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
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Unilever SAP</h1>
        </div>
        <nav>
          <ul className="sidebar-nav">
            <li className="nav-item">
              <Link 
                to="/dashboard" 
                className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}
              >
                Dashboard
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                to="/dashboards" 
                className={`nav-link ${isActive('/dashboards') ? 'active' : ''}`}
              >
                Dashboards
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                to="/incidents" 
                className={`nav-link ${isActive('/incidents') ? 'active' : ''}`}
              >
                Incidents
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                to="/agents" 
                className={`nav-link ${isActive('/agents') ? 'active' : ''}`}
              >
                Agents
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