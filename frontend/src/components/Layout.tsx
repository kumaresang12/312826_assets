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
        <div className="sidebar-brand">
          <h1>GST Compliance</h1>
        </div>
        <nav>
          <Link to="/dashboard" className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}>
            Dashboard
          </Link>
          <Link to="/transactions" className={`nav-link ${isActive('/transactions') ? 'active' : ''}`}>
            Transactions
          </Link>
          <Link to="/gst-returns" className={`nav-link ${isActive('/gst-returns') ? 'active' : ''}`}>
            GST Returns
          </Link>
          <Link to="/customers" className={`nav-link ${isActive('/customers') ? 'active' : ''}`}>
            Customers
          </Link>
        </nav>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}