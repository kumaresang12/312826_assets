import { Link, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const getPageTitle = () => {
    if (location.pathname.startsWith('/tickets')) return 'Support Tickets';
    if (location.pathname.startsWith('/customers')) return 'Customers';
    if (location.pathname.startsWith('/agents')) return 'Agents';
    return 'Support Center';
  };

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-title">Support Center</div>
        </div>
        <nav className="sidebar-nav">
          <Link
            to="/tickets"
            className={`nav-link ${location.pathname.startsWith('/tickets') ? 'active' : ''}`}
          >
            Tickets
          </Link>
          <Link
            to="/customers"
            className={`nav-link ${location.pathname.startsWith('/customers') ? 'active' : ''}`}
          >
            Customers
          </Link>
          <Link
            to="/agents"
            className={`nav-link ${location.pathname.startsWith('/agents') ? 'active' : ''}`}
          >
            Agents
          </Link>
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <div className="topbar-title">{getPageTitle()}</div>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  );
}