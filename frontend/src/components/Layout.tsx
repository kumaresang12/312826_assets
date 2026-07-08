import { useLocation, Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="layout">
      <aside className="sidebar">
        <h1 className="sidebar-title">Test Migration</h1>
        <nav>
          <ul className="sidebar-nav">
            <li className="nav-item">
              <Link to="/dashboard" className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}>
                Dashboard
              </Link>
            </li>
            <li className="nav-item">
              <Link to="/packages" className={`nav-link ${isActive('/packages') ? 'active' : ''}`}>
                Packages
              </Link>
            </li>
            <li className="nav-item">
              <Link to="/test-files" className={`nav-link ${isActive('/test-files') ? 'active' : ''}`}>
                Test Files
              </Link>
            </li>
            <li className="nav-item">
              <Link to="/migrations" className={`nav-link ${isActive('/migrations') ? 'active' : ''}`}>
                Migrations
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