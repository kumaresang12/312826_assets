import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: '📊' },
  { path: '/modules', label: 'Modules', icon: '📦' },
  { path: '/defects', label: 'Defects', icon: '🐛' },
  { path: '/metrics', label: 'Metrics', icon: '📈' },
];
const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/modules': 'Modules',
  '/defects': 'Defects',
  '/metrics': 'Metrics',
};
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const basePath = '/' + location.pathname.split('/')[1];
  const title = pageTitles[basePath] || 'Migration Tracker';
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-title">Migration Tracker</div>
          <div className="sidebar-subtitle">Angular → React</div>
        </div>
        <nav>
          <ul className="nav-list">
            {navItems.map((item) => (
              <li key={item.path} className="nav-item">
                <NavLink to={item.path} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                  <span className="nav-icon">{item.icon}</span>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">{title}</h1>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}