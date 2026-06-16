import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
const navItems = [
  { to: '/dashboard', icon: '📊', label: 'Dashboard' },
  { to: '/students', icon: '👨‍🎓', label: 'Students' },
  { to: '/import', icon: '📥', label: 'Import Data' },
  { to: '/audit-logs', icon: '📋', label: 'Audit Logs' }
];
function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/dashboard') return 'Dashboard';
    if (path === '/students') return 'Students';
    if (path.startsWith('/students/')) return 'Student Profile';
    if (path === '/import') return 'Import Data';
    if (path === '/audit-logs') return 'Audit Logs';
    return 'Student Information System';
  };
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">🎓</div>
            <span>Student SIS</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">{getPageTitle()}</h1>
          <div className="topbar-actions">
            <span style={{ fontSize: '14px', color: 'var(--color-text-secondary)' }}>
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </span>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}
export default Layout;