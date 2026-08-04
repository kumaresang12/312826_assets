import { useLocation } from 'react-router-dom';
import { Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  
  const isActive = (path: string) => {
    if (path === '/' && location.pathname === '/') return true;
    if (path !== '/' && location.pathname.startsWith(path)) return true;
    return false;
  };

  return (
    <div className="app-layout">
      <nav className="sidebar">
        <div className="sidebar-title">Stock Ticker</div>
        <div className="nav-links">
          <Link 
            to="/" 
            className={`nav-link ${isActive('/') ? 'active' : ''}`}
          >
            🔍 Search
          </Link>
          <Link 
            to="/watchlist" 
            className={`nav-link ${isActive('/watchlist') ? 'active' : ''}`}
          >
            📋 Watchlist
          </Link>
          <Link 
            to="/market" 
            className={`nav-link ${isActive('/market') ? 'active' : ''}`}
          >
            📈 Market Status
          </Link>
        </div>
      </nav>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}