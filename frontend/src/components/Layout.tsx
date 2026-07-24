import { useLocation, Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navLinks = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/users', label: 'Users' },
    { path: '/classes', label: 'Classes' },
    { path: '/attendance', label: 'Attendance' },
    { path: '/corrections', label: 'Corrections' }
  ];

  return (
    <div className="app">
      <nav className="sidebar">
        <div className="sidebar-title">Attendance Manager</div>
        {navLinks.map(link => (
          <Link
            key={link.path}
            to={link.path}
            className={`nav-link ${location.pathname === link.path ? 'active' : ''}`}
          >
            {link.label}
          </Link>
        ))}
      </nav>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}

export default Layout;