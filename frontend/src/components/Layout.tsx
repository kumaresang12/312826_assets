import { Link, useLocation, Outlet } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/users', label: 'Profile' },
    { path: '/programs', label: 'Programs' },
    { path: '/progress', label: 'Progress' }
  ];

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Student Portal</h1>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="main">
        <header className="header">
          <h2>Student Onboarding System</h2>
        </header>
        <div className="content">
          {children || <Outlet />}
        </div>
      </main>
    </div>
  );
}