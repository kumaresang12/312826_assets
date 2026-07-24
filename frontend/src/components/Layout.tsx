import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  return (
    <div className="layout">
      <div className="sidebar">
        <h1>🐾 Kitty Hospital</h1>
        <nav className="nav-links">
          <Link 
            to="/patients" 
            className={`nav-link ${location.pathname.startsWith('/patients') ? 'active' : ''}`}
          >
            Patients
          </Link>
          <Link 
            to="/appointments" 
            className={`nav-link ${location.pathname.startsWith('/appointments') ? 'active' : ''}`}
          >
            Appointments
          </Link>
          <Link 
            to="/medical-records" 
            className={`nav-link ${location.pathname.startsWith('/medical-records') ? 'active' : ''}`}
          >
            Medical Records
          </Link>
        </nav>
      </div>
      <div className="main-content">
        {children}
      </div>
    </div>
  )
}