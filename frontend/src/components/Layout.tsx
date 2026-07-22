import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/routes', label: 'Routes' },
    { path: '/vehicles', label: 'Vehicles' },
    { path: '/drivers', label: 'Drivers' },
    { path: '/bookings', label: 'Bookings' },
    { path: '/trips', label: 'Trips' }
  ];

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Shuttle Transport</h1>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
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
          <h2 className="page-title">
            {navItems.find(item => item.path === location.pathname)?.label || 'Transport Management'}
          </h2>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  );
}