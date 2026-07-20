import { NavLink, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  return (
    <div className="layout">
      <nav className="sidebar">
        <h1>Hostel Manager</h1>
        <div>
          <NavLink 
            to="/rooms" 
            className={`nav-link ${location.pathname === '/rooms' ? 'active' : ''}`}
          >
            Rooms
          </NavLink>
          <NavLink 
            to="/bookings" 
            className={`nav-link ${location.pathname === '/bookings' ? 'active' : ''}`}
          >
            Bookings
          </NavLink>
        </div>
      </nav>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}