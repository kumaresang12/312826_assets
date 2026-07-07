import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation()

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Healthcare EHR</h1>
        </div>
        <nav className="sidebar-nav">
          <Link
            to="/patients"
            className={`sidebar-link ${location.pathname === '/patients' ? 'active' : ''}`}
          >
            Patients
          </Link>
          <Link
            to="/encounters"
            className={`sidebar-link ${location.pathname === '/encounters' ? 'active' : ''}`}
          >
            Encounters
          </Link>
          <Link
            to="/orders"
            className={`sidebar-link ${location.pathname === '/orders' ? 'active' : ''}`}
          >
            Orders
          </Link>
        </nav>
      </div>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}

export default Layout