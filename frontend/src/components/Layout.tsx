import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/pipelines', label: 'Pipelines', icon: '🔄' },
    { path: '/jobs', label: 'Migration Jobs', icon: '⚙️' },
    { path: '/checkpoints', label: 'Checkpoints', icon: '✅' },
  ];
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-title">ETL Pipeline</div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-link ${isActive || location.pathname.startsWith(item.path.replace('/dashboard', '/dash')) ? 'active' : ''}`}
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