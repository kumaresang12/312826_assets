import { useLocation, Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navLinks = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/my-courses', label: 'My Courses' },
    { path: '/courses', label: 'Course Catalog' },
    { path: '/profile', label: 'Profile' },
    { path: '/preferences', label: 'Preferences' }
  ];

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Student Portal</h1>
        </div>
        <nav className="sidebar-nav">
          {navLinks.map((link) => (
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
        <div className="topbar">
          <h1 className="page-title">Student Portal</h1>
        </div>
        <div className="content">
          {children}
        </div>
      </main>
    </div>
  );
}