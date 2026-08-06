import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation();

  return (
    <div className="layout">
      <nav className="sidebar">
        <div className="sidebar-brand">
          Password Reset Service
        </div>
        <ul className="nav-list">
          <li className="nav-item">
            <Link 
              to="/reset-requests" 
              className={`nav-link ${location.pathname === '/reset-requests' ? 'active' : ''}`}
            >
              Reset Requests
            </Link>
          </li>
          <li className="nav-item">
            <Link 
              to="/tickets" 
              className={`nav-link ${location.pathname === '/tickets' ? 'active' : ''}`}
            >
              Tickets
            </Link>
          </li>
          <li className="nav-item">
            <Link 
              to="/audit-logs" 
              className={`nav-link ${location.pathname === '/audit-logs' ? 'active' : ''}`}
            >
              Audit Logs
            </Link>
          </li>
          <li className="nav-item">
            <Link 
              to="/risk-assessments" 
              className={`nav-link ${location.pathname === '/risk-assessments' ? 'active' : ''}`}
            >
              Risk Assessments
            </Link>
          </li>
        </ul>
      </nav>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}

export default Layout