import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Hotel Manager</h1>
        </div>
        <nav className="sidebar-nav">
          <Link 
            to="/guests" 
            className={`nav-link ${location.pathname === '/guests' ? 'active' : ''}`}
          >
            Guests
          </Link>
          <Link 
            to="/reservations" 
            className={`nav-link ${location.pathname === '/reservations' ? 'active' : ''}`}
          >
            Reservations
          </Link>
          <Link 
            to="/billing" 
            className={`nav-link ${location.pathname === '/billing' ? 'active' : ''}`}
          >
            Billing
          </Link>
        </nav>
      </div>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}