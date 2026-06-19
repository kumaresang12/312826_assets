import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { path: '/', label: 'Dashboard', icon: '📊' },
    { path: '/test-suites', label: 'Test Suites', icon: '📁' },
    { path: '/test-cases', label: 'Test Cases', icon: '📝' },
    { path: '/test-executions', label: 'Executions', icon: '▶️' },
  ];
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <h1 className="sidebar-title">Test Manager</h1>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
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