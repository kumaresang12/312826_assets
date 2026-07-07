import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const isActive = (path: string) => location.pathname === path

  return (
    <div>
      <div className="sidebar">
        <h2 style={{ color: 'var(--color-primary)', marginBottom: 'var(--spacing-lg)' }}>
          Enrollment Platform
        </h2>
        <nav>
          <ul className="sidebar-nav">
            <li>
              <Link to="/dashboard" className={isActive('/dashboard') ? 'active' : ''}>
                Dashboard
              </Link>
            </li>
            <li>
              <Link to="/courses" className={isActive('/courses') ? 'active' : ''}>
                Courses
              </Link>
            </li>
            <li>
              <Link to="/enrollment-status" className={isActive('/enrollment-status') ? 'active' : ''}>
                Enrollment Status
              </Link>
            </li>
            <li>
              <Link to="/faculty-review" className={isActive('/faculty-review') ? 'active' : ''}>
                Faculty Review
              </Link>
            </li>
            <li>
              <Link to="/admin-cohorts" className={isActive('/admin-cohorts') ? 'active' : ''}>
                Manage Cohorts
              </Link>
            </li>
            <li>
              <Link to="/admin-users" className={isActive('/admin-users') ? 'active' : ''}>
                Manage Users
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="main-content">
        {children}
      </div>
    </div>
  )
}