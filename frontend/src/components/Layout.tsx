import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { path: '/patients', label: 'Patients', icon: '👤' },
    { path: '/appointments', label: 'Appointments', icon: '📅' },
    { path: '/providers', label: 'Providers', icon: '🩺' }
  ];
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-title">🏥 Hospital PMS</div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={`sidebar-link ${location.pathname.startsWith(item.path) ? 'active' : ''}`}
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