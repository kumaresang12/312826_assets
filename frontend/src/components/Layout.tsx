import { useLocation, Link } from 'react-router-dom'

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
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">SAP Observability</h1>
        </div>
        <nav>
          <ul className="nav-links">
            <li>
              <Link 
                to="/dashboard" 
                className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}
              >
                Executive Dashboard
              </Link>
            </li>
            <li>
              <Link 
                to="/incidents" 
                className={`nav-link ${isActive('/incidents') ? 'active' : ''}`}
              >
                Incidents
              </Link>
            </li>
            <li>
              <Link 
                to="/operations" 
                className={`nav-link ${isActive('/operations') ? 'active' : ''}`}
              >
                Operations
              </Link>
            </li>
            <li>
              <Link 
                to="/systems" 
                className={`nav-link ${isActive('/systems') ? 'active' : ''}`}
              >
                Systems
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