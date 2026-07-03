import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navLinks = [
    { path: '/students', label: 'Students' },
    { path: '/classes', label: 'Classes' },
    { path: '/attendance', label: 'Attendance' },
    { path: '/instructors', label: 'Instructors' },
  ];

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Attendance Manager</h1>
        </div>
        <nav className="sidebar-nav">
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
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}