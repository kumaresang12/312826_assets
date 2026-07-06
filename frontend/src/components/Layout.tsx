import React from 'react'
import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="layout">
      <div className="sidebar">
        <h1 className="sidebar-title">Student Portal</h1>
        <nav>
          <ul className="nav-list">
            <li className="nav-item">
              <Link to="/users" className={`nav-link ${isActive('/users') ? 'active' : ''}`}>
                Users
              </Link>
            </li>
            <li className="nav-item">
              <Link to="/documents" className={`nav-link ${isActive('/documents') ? 'active' : ''}`}>
                Documents
              </Link>
            </li>
            <li className="nav-item">
              <Link to="/courses" className={`nav-link ${isActive('/courses') ? 'active' : ''}`}>
                Courses
              </Link>
            </li>
            <li className="nav-item">
              <Link to="/enrollments" className={`nav-link ${isActive('/enrollments') ? 'active' : ''}`}>
                Enrollments
              </Link>
            </li>
            <li className="nav-item">
              <Link to="/payments" className={`nav-link ${isActive('/payments') ? 'active' : ''}`}>
                Payments
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h1 className="page-title">Student Onboarding Platform</h1>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  );
}

export default Layout;