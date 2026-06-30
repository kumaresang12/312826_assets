import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { path: '/admin', label: 'Dashboard', icon: '📊' },
    { path: '/admin/students', label: 'Students', icon: '👥' },
    { path: '/admin/programs', label: 'Programs', icon: '📚' },
    { path: '/admin/failed-submissions', label: 'Failed Submissions', icon: '⚠️' }
  ];
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-brand">Student Portal</div>
        <nav>
          <ul className="sidebar-nav">
            {navItems.map(item => (
              <li key={item.path}>
                <NavLink to={item.path} className={location.pathname === item.path ? 'active' : ''}>
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}