import { Link, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navLinks = [
    { path: '/students', label: 'Students' },
    { path: '/classes', label: 'Classes' },
    { path: '/attendance', label: 'Attendance' },
    { path: '/check-in', label: 'Check In' }
  ];

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-title">School Attendance</div>
        <nav>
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
      </div>
      <div className="main-content">
        {children}
      </div>
    </div>
  );
}