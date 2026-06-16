import { useLocation, Link } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navLinks = [
    { path: '/', label: 'Dashboard', icon: '📊' },
    { path: '/students', label: 'Students', icon: '👥' },
    { path: '/attendance', label: 'Attendance', icon: '✓' },
    { path: '/courses', label: 'Courses', icon: '📚' },
    { path: '/analytics', label: 'Analytics', icon: '📈' },
    { path: '/reports', label: 'Reports', icon: '📄' }
  ];
  return (
    <div className="layout">
      <aside className="layout-sidebar">
        <div className="layout-sidebar-header">
          <div className="layout-sidebar-title">School System</div>
        </div>
        <nav className="layout-sidebar-nav">
          {navLinks.map(link => (
            <Link
              key={link.path}
              to={link.path}
              className={`layout-sidebar-link ${location.pathname === link.path ? 'active' : ''}`}
            >
              <span className="layout-sidebar-icon">{link.icon}</span>
              {link.label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="layout-main">
        <header className="layout-topbar">
          <div className="layout-topbar-title">Attendance & Records Management</div>
        </header>
        <main className="layout-content">{children}</main>
      </div>
    </div>
  );
}