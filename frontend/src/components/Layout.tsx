import React from 'react';
import { useLocation, Link } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-title">Student Portal</div>
        <nav>
          <Link to="/users" className={`nav-link ${isActive('/users') ? 'active' : ''}`}>
            Users
          </Link>
          <Link to="/profiles" className={`nav-link ${isActive('/profiles') ? 'active' : ''}`}>
            Profiles
          </Link>
          <Link to="/courses" className={`nav-link ${isActive('/courses') ? 'active' : ''}`}>
            Courses
          </Link>
          <Link to="/enrollment-requests" className={`nav-link ${isActive('/enrollment-requests') ? 'active' : ''}`}>
            Enrollment Requests
          </Link>
          <Link to="/enrollments" className={`nav-link ${isActive('/enrollments') ? 'active' : ''}`}>
            Enrollments
          </Link>
          <Link to="/audit-logs" className={`nav-link ${isActive('/audit-logs') ? 'active' : ''}`}>
            Audit Logs
          </Link>
        </nav>
      </div>
      <div className="main-content">
        {children}
      </div>
    </div>
  );
}