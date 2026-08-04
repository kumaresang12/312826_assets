import { Link, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Webinar Hub</h1>
        </div>
        <nav className="sidebar-nav">
          <Link 
            to="/dashboard" 
            className={`nav-item ${location.pathname === '/dashboard' ? 'active' : ''}`}
          >
            Dashboard
          </Link>
          <Link 
            to="/webinars" 
            className={`nav-item ${location.pathname === '/webinars' ? 'active' : ''}`}
          >
            Webinars
          </Link>
          <Link 
            to="/registrations" 
            className={`nav-item ${location.pathname === '/registrations' ? 'active' : ''}`}
          >
            Registrations
          </Link>
        </nav>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}