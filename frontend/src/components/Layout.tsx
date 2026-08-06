import { useLocation, Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1>Support Tickets</h1>
        </div>
        <nav className="nav-links">
          <Link to="/dashboard" className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}>
            📊 Dashboard
          </Link>
          <Link to="/tickets" className={`nav-link ${isActive('/tickets') ? 'active' : ''}`}>
            🎫 Tickets
          </Link>
          <Link to="/agents" className={`nav-link ${isActive('/agents') ? 'active' : ''}`}>
            👥 Agents
          </Link>
        </nav>
      </div>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}