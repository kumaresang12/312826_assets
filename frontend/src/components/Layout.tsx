import { useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  return (
    <div className="layout">
      <div className="sidebar">
        <h1 className="sidebar-title">Hotel Management</h1>
        <nav className="nav-links">
          <a 
            href="/guests" 
            className={`nav-link ${location.pathname === '/guests' ? 'active' : ''}`}
          >
            👥 Guests
          </a>
          <a 
            href="/reservations" 
            className={`nav-link ${location.pathname === '/reservations' ? 'active' : ''}`}
          >
            📅 Reservations
          </a>
          <a 
            href="/rooms" 
            className={`nav-link ${location.pathname === '/rooms' ? 'active' : ''}`}
          >
            🏠 Rooms
          </a>
        </nav>
      </div>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}