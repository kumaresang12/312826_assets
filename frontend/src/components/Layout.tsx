import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/leads/new', label: 'New Lead', icon: '➕' },
    { path: '/leads', label: 'All Leads', icon: '📋' },
    { path: '/review', label: 'Manager Review', icon: '✅' },
    { path: '/team', label: 'Team', icon: '👥' },
    { path: '/notifications', label: 'Notifications', icon: '🔔' },
  ];
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">SalesFlow CRM</div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink key={item.path} to={item.path} className={({ isActive }) => `sidebar-link ${isActive || location.pathname.startsWith(item.path.split('/')[1] === 'leads' && item.path === '/leads' ? '/leads' : item.path) ? 'active' : ''}`}>
              <span className="sidebar-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}