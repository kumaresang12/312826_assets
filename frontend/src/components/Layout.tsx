import { Link, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-title">Migration Platform</div>
        <nav>
          <ul className="nav-list">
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
                to="/services" 
                className={`nav-link ${isActive('/services') ? 'active' : ''}`}
              >
                Services
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                to="/parallel-runs" 
                className={`nav-link ${isActive('/parallel-runs') ? 'active' : ''}`}
              >
                Parallel Runs
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                to="/compliance" 
                className={`nav-link ${isActive('/compliance') ? 'active' : ''}`}
              >
                Compliance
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