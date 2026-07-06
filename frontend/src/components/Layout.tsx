import { useLocation, Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/classes', label: 'Classes' },
    { path: '/sessions', label: 'Sessions' },
    { path: '/attendance', label: 'Attendance' },
    { path: '/appeals', label: 'Appeals' },
    { path: '/users', label: 'Users' },
  ];

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Attendance Manager</h1>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      
      <div className="main-content">
        <header className="topbar">
          <h1 className="page-title">
            {navItems.find(item => item.path === location.pathname)?.label || 'Dashboard'}
          </h1>
        </header>
        
        <main className="content">
          {children}
        </main>
      </div>
    </div>
  );
}