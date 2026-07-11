import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  return (
    <div className="layout">
      <div className="sidebar">
        <h1 className="sidebar-title">Loan Manager</h1>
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
                to="/applications" 
                className={`nav-link ${location.pathname === '/applications' ? 'active' : ''}`}
              >
                Applications
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                to="/loans" 
                className={`nav-link ${location.pathname === '/loans' ? 'active' : ''}`}
              >
                Loans
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="main-content">
        {children}
      </div>
    </div>
  )
}