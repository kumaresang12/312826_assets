import { Link, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/restaurants', label: 'Restaurants', icon: '🍽️' },
    { path: '/orders', label: 'Orders', icon: '📋' },
    { path: '/delivery-partners', label: 'Delivery Partners', icon: '🚚' }
  ];

  return (
    <div className="app-layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">FoodieLocal</h1>
        </div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
            >
              <span>{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h2 className="topbar-title">Admin Dashboard</h2>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  );
}

export default Layout;