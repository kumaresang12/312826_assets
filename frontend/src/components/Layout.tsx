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
        <h1 className="sidebar-title">Order Management</h1>
        <nav className="sidebar-nav">
          <Link 
            to="/orders" 
            className={`nav-link ${isActive('/orders') ? 'active' : ''}`}
          >
            Orders
          </Link>
          <Link 
            to="/customers" 
            className={`nav-link ${isActive('/customers') ? 'active' : ''}`}
          >
            Customers
          </Link>
          <Link 
            to="/payments" 
            className={`nav-link ${isActive('/payments') ? 'active' : ''}`}
          >
            Payments
          </Link>
        </nav>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}