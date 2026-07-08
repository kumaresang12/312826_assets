import { useLocation, Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/restaurants', label: 'Restaurants' },
    { path: '/orders', label: 'Orders' },
    { path: '/delivery-partners', label: 'Delivery Partners' },
    { path: '/hubs', label: 'Hubs' },
  ];

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">NextDine</h1>
        </div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h2 className="topbar-title">Food Delivery Management</h2>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  );
}