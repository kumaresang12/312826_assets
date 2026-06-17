import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const links = [
    { to: '/dashboard', label: 'Dashboard', icon: '📊' },
    { to: '/patients', label: 'Patients', icon: '👥' },
    { to: '/providers', label: 'Providers', icon: '⚕️' },
    { to: '/appointments', label: 'Appointments', icon: '📅' },
    { to: '/medical-records', label: 'Medical Records', icon: '📋' },
    { to: '/billing', label: 'Billing', icon: '💳' },
  ];
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-title">Patient Management</div>
        <nav className="sidebar-nav">
          {links.map(link => (
            <NavLink key={link.to} to={link.to} className={`sidebar-link ${location.pathname.startsWith(link.to) ? 'active' : ''}`}>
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