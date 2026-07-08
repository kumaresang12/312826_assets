import { Link, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">TimeCrafter</h1>
        </div>
        <nav className="sidebar-nav">
          <Link 
            to="/conversions" 
            className={`nav-link ${isActive('/conversions') ? 'active' : ''}`}
          >
            Converter
          </Link>
          <Link 
            to="/favorites" 
            className={`nav-link ${isActive('/favorites') ? 'active' : ''}`}
          >
            Favorites
          </Link>
          <Link 
            to="/meetings" 
            className={`nav-link ${isActive('/meetings') ? 'active' : ''}`}
          >
            Meetings
          </Link>
          <Link 
            to="/calendars" 
            className={`nav-link ${isActive('/calendars') ? 'active' : ''}`}
          >
            Calendars
          </Link>
          <Link 
            to="/timezones" 
            className={`nav-link ${isActive('/timezones') ? 'active' : ''}`}
          >
            Timezones
          </Link>
        </nav>
      </div>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}

export default Layout;