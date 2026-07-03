import { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  return (
    <div className="layout">
      <aside className="sidebar">
        <h1 className="sidebar-title">Student Portal</h1>
        <nav>
          <ul className="nav-menu">
            <li className="nav-item">
              <Link 
                to="/students" 
                className={`nav-link ${location.pathname === '/students' ? 'active' : ''}`}
              >
                Students
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                to="/documents" 
                className={`nav-link ${location.pathname === '/documents' ? 'active' : ''}`}
              >
                Documents
              </Link>
            </li>
            <li className="nav-item">
              <Link 
                to="/verification-requests" 
                className={`nav-link ${location.pathname === '/verification-requests' ? 'active' : ''}`}
              >
                Verification Requests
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