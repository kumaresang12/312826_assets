import { Link, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Student Recruitment</h1>
        </div>
        <nav className="sidebar-nav">
          <Link to="/dashboard" className={`nav-link ${location.pathname === '/dashboard' ? 'active' : ''}`}>
            Dashboard
          </Link>
          <Link to="/jobs" className={`nav-link ${location.pathname === '/jobs' ? 'active' : ''}`}>
            Jobs
          </Link>
          <Link to="/applications" className={`nav-link ${location.pathname === '/applications' ? 'active' : ''}`}>
            Applications
          </Link>
          <Link to="/students" className={`nav-link ${location.pathname === '/students' ? 'active' : ''}`}>
            Students
          </Link>
          <Link to="/companies" className={`nav-link ${location.pathname === '/companies' ? 'active' : ''}`}>
            Companies
          </Link>
          <Link to="/notifications" className={`nav-link ${location.pathname === '/notifications' ? 'active' : ''}`}>
            Notifications
          </Link>
        </nav>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}