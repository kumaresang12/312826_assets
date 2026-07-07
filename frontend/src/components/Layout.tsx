import { Link, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === '/dashboard') return location.pathname === path;
    return location.pathname.startsWith(path);
  };

  return (
    <div className="layout">
      <aside className="sidebar">
        <h1 className="sidebar-title">Transport Management</h1>
        <nav>
          <ul className="sidebar-nav">
            <li className="sidebar-nav-item">
              <Link 
                to="/dashboard" 
                className={`sidebar-nav-link ${isActive('/dashboard') ? 'active' : ''}`}
              >
                Dashboard
              </Link>
            </li>
            <li className="sidebar-nav-item">
              <Link 
                to="/shipments" 
                className={`sidebar-nav-link ${isActive('/shipments') ? 'active' : ''}`}
              >
                Shipments
              </Link>
            </li>
            <li className="sidebar-nav-item">
              <Link 
                to="/carriers" 
                className={`sidebar-nav-link ${isActive('/carriers') ? 'active' : ''}`}
              >
                Carriers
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