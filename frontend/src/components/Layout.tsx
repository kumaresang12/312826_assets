import { useLocation, Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const isActive = (path: string) => {
    return location.pathname.startsWith(path);
  };

  return (
    <div className="layout">
      <aside className="sidebar">
        <h1 className="sidebar-title">Transport Management</h1>
        <nav>
          <ul className="nav-list">
            <li className="nav-item">
              <Link to="/bookings" className={`nav-link ${isActive('/bookings') ? 'active' : ''}`}>
                📦 Bookings
              </Link>
            </li>
            <li className="nav-item">
              <Link to="/customers" className={`nav-link ${isActive('/customers') ? 'active' : ''}`}>
                👥 Customers
              </Link>
            </li>
            <li className="nav-item">
              <Link to="/pricing" className={`nav-link ${isActive('/pricing') ? 'active' : ''}`}>
                💰 Pricing Rules
              </Link>
            </li>
            <li className="nav-item">
              <Link to="/estimate" className={`nav-link ${isActive('/estimate') ? 'active' : ''}`}>
                🧮 Get Quote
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