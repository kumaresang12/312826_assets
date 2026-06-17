import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: '📊' },
    { to: '/applications', label: 'Applications', icon: '📱' },
    { to: '/waves', label: 'Waves', icon: '🌊' },
    { to: '/executions', label: 'Executions', icon: '⚡' },
  ];
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-title">☁️ Migration Tracker</div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={`sidebar-link ${location.pathname.startsWith(item.to) ? 'active' : ''}`}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}