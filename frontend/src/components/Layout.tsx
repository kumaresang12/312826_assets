import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const links = [
    { to: '/dashboard', label: 'Dashboard', icon: '📊' },
    { to: '/bookings', label: 'Bookings', icon: '📅' },
    { to: '/trips', label: 'Trips', icon: '🚗' },
    { to: '/drivers', label: 'Drivers', icon: '👤' },
    { to: '/vehicles', label: 'Vehicles', icon: '🚙' },
    { to: '/customers', label: 'Customers', icon: '👥' },
    { to: '/ratings', label: 'Ratings', icon: '⭐' },
  ];
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">🚚 TMS</div>
        <nav className="sidebar-nav">
          {links.map(link => (
            <NavLink key={link.to} to={link.to} className={`sidebar-link ${location.pathname === link.to ? 'active' : ''}`}>
              <span>{link.icon}</span>
              <span>{link.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}