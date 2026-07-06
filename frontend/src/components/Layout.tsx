import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const isActive = (path: string) => location.pathname === path

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h2 className="sidebar-title">Leave Manager</h2>
        </div>
        <nav className="sidebar-nav">
          <Link 
            to="/dashboard" 
            className={`nav-item ${isActive('/dashboard') ? 'active' : ''}`}
          >
            Dashboard
          </Link>
          <Link 
            to="/leave-requests" 
            className={`nav-item ${isActive('/leave-requests') ? 'active' : ''}`}
          >
            Leave Requests
          </Link>
          <Link 
            to="/employees" 
            className={`nav-item ${isActive('/employees') ? 'active' : ''}`}
          >
            Employees
          </Link>
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h1>Leave Management System</h1>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  )
}