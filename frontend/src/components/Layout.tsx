import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const isActive = (path: string) => location.pathname === path

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <h1>Healthcare</h1>
        </div>
        <nav>
          <ul className="sidebar-nav">
            <li>
              <Link to="/dashboard" className={isActive('/dashboard') ? 'active' : ''}>
                Dashboard
              </Link>
            </li>
            <li>
              <Link to="/appointments" className={isActive('/appointments') ? 'active' : ''}>
                My Appointments
              </Link>
            </li>
            <li>
              <Link to="/doctors" className={isActive('/doctors') ? 'active' : ''}>
                Doctors
              </Link>
            </li>
            <li>
              <Link to="/availability" className={isActive('/availability') ? 'active' : ''}>
                My Schedule
              </Link>
            </li>
            <li>
              <Link to="/availability-slots" className={isActive('/availability-slots') ? 'active' : ''}>
                Manage Availability
              </Link>
            </li>
            <li>
              <Link to="/approve" className={isActive('/approve') ? 'active' : ''}>
                All Appointments
              </Link>
            </li>
            <li>
              <Link to="/admin/users" className={isActive('/admin/users') ? 'active' : ''}>
                User Management
              </Link>
            </li>
            <li>
              <Link to="/admin/audit-logs" className={isActive('/admin/audit-logs') ? 'active' : ''}>
                Audit Logs
              </Link>
            </li>
          </ul>
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h2>Healthcare Scheduling</h2>
          <div className="user-menu">
            <div className="user-avatar">JD</div>
            <Link to="/logout" className="btn btn-outline">Logout</Link>
          </div>
        </header>
        <div className="page-content">
          {children}
        </div>
      </main>
    </div>
  )
}