import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode
}

function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const isActive = (path: string) => {
    return location.pathname === path
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          🚛 Transport Manager
        </div>
        <nav>
          <Link 
            to="/dashboard" 
            className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}
          >
            <span className="nav-icon">📊</span>
            Dashboard
          </Link>
          <Link 
            to="/bookings" 
            className={`nav-link ${isActive('/bookings') ? 'active' : ''}`}
          >
            <span className="nav-icon">📋</span>
            Bookings
          </Link>
          <Link 
            to="/drivers" 
            className={`nav-link ${isActive('/drivers') ? 'active' : ''}`}
          >
            <span className="nav-icon">👨‍💼</span>
            Drivers
          </Link>
          <Link 
            to="/vehicles" 
            className={`nav-link ${isActive('/vehicles') ? 'active' : ''}`}
          >
            <span className="nav-icon">🚗</span>
            Vehicles
          </Link>
          <Link 
            to="/assignments" 
            className={`nav-link ${isActive('/assignments') ? 'active' : ''}`}
          >
            <span className="nav-icon">📍</span>
            Assignments
          </Link>
        </nav>
      </aside>
      <main className="main">
        {children}
      </main>
    </div>
  )
}

export default Layout