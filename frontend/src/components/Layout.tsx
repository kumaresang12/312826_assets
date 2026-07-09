import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <h1 className="sidebar-title">Customer Onboarding</h1>
        <nav>
          <ul className="nav-links">
            <li>
              <Link 
                to="/customers" 
                className={`nav-link ${location.pathname === '/customers' ? 'active' : ''}`}
              >
                Customers
              </Link>
            </li>
            <li>
              <Link 
                to="/documents" 
                className={`nav-link ${location.pathname === '/documents' ? 'active' : ''}`}
              >
                Documents
              </Link>
            </li>
            <li>
              <Link 
                to="/verification-logs" 
                className={`nav-link ${location.pathname === '/verification-logs' ? 'active' : ''}`}
              >
                Verification Logs
              </Link>
            </li>
          </ul>
        </nav>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}