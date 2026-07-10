import { useLocation } from 'react-router-dom';
import { Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === '/dashboard') {
      return location.pathname === '/dashboard';
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="layout">
      <nav className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">TechFlow</h1>
        </div>
        <ul className="nav-menu">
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
              to="/tickets"
              className={`nav-link ${isActive('/tickets') ? 'active' : ''}`}
            >
              Tickets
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
          <li className="nav-item">
            <Link
              to="/customers"
              className={`nav-link ${isActive('/customers') ? 'active' : ''}`}
            >
              Customers
            </Link>
          </li>
        </ul>
      </nav>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}