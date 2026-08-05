import { useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/employees', label: 'Employees' },
    { path: '/courses', label: 'Courses' },
    { path: '/enrollments', label: 'Enrollments' },
    { path: '/escalations', label: 'Escalations' },
  ];

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">HRIS-LMS</h1>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <a
              key={item.path}
              href={item.path}
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h2 className="topbar-title">HRIS-LMS Integration</h2>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  );
}