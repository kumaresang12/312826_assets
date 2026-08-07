import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: '📊' },
    { to: '/applications', label: 'Applications', icon: '📋' },
    { to: '/documents', label: 'Documents', icon: '📄' },
    { to: '/tasks', label: 'Tasks', icon: '✅' },
  ];
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">MortgageFlow</div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav-link ${isActive || location.pathname.startsWith(item.to) ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}