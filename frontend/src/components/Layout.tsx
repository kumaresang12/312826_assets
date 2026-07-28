import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const isActive = (path: string) => location.pathname === path

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Leave Management</h1>
        </div>
        <nav className="sidebar-nav">
          <Link to="/dashboard" className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}>
            <span className="nav-icon">📊</span>
            Dashboard
          </Link>
          <Link to="/requests" className={`nav-link ${isActive('/requests') ? 'active' : ''}`}>
            <span className="nav-icon">📝</span>
            My Requests
          </Link>
          <Link to="/approvals" className={`nav-link ${isActive('/approvals') ? 'active' : ''}`}>
            <span className="nav-icon">✅</span>
            Pending Approvals
          </Link>
          <Link to="/balances" className={`nav-link ${isActive('/balances') ? 'active' : ''}`}>
            <span className="nav-icon">⚖️</span>
            Leave Balances
          </Link>
          <Link to="/notifications" className={`nav-link ${isActive('/notifications') ? 'active' : ''}`}>
            <span className="nav-icon">🔔</span>
            Notifications
          </Link>
        </nav>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}