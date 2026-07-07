import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/dashboard':
        return 'Dashboard'
      case '/patients':
        return 'Patients'
      case '/clinical-notes':
        return 'Clinical Notes'
      case '/providers':
        return 'Providers'
      default:
        if (location.pathname.startsWith('/patients/')) return 'Patient Details'
        if (location.pathname.startsWith('/clinical-notes/')) return 'Clinical Note Details'
        if (location.pathname.startsWith('/providers/')) return 'Provider Details'
        return 'ALPHA Life Healthcare'
    }
  }

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">ALPHA Life</h1>
        </div>
        <nav>
          <ul className="nav-list">
            <li className="nav-item">
              <Link
                to="/dashboard"
                className={`nav-link ${location.pathname === '/dashboard' ? 'active' : ''}`}
              >
                Dashboard
              </Link>
            </li>
            <li className="nav-item">
              <Link
                to="/patients"
                className={`nav-link ${location.pathname.startsWith('/patients') ? 'active' : ''}`}
              >
                Patients
              </Link>
            </li>
            <li className="nav-item">
              <Link
                to="/clinical-notes"
                className={`nav-link ${location.pathname.startsWith('/clinical-notes') ? 'active' : ''}`}
              >
                Clinical Notes
              </Link>
            </li>
            <li className="nav-item">
              <Link
                to="/providers"
                className={`nav-link ${location.pathname.startsWith('/providers') ? 'active' : ''}`}
              >
                Providers
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h2 className="topbar-title">{getPageTitle()}</h2>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  )
}