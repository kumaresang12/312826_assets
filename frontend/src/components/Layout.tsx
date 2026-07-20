import { useLocation } from 'react-router-dom'
import { Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const isActive = (path: string) => location.pathname === path

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Hospital Management</h1>
        </div>
        <nav className="sidebar-nav">
          <Link 
            to="/patients" 
            className={`nav-item ${isActive('/patients') ? 'active' : ''}`}
          >
            Patients
          </Link>
          <Link 
            to="/appointments" 
            className={`nav-item ${isActive('/appointments') ? 'active' : ''}`}
          >
            Appointments
          </Link>
          <Link 
            to="/bills" 
            className={`nav-item ${isActive('/bills') ? 'active' : ''}`}
          >
            Billing
          </Link>
          <Link 
            to="/medications" 
            className={`nav-item ${isActive('/medications') ? 'active' : ''}`}
          >
            Pharmacy
          </Link>
        </nav>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}