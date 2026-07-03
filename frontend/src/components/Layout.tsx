import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  return (
    <div className="app">
      <div className="sidebar">
        <div className="sidebar-title">
          Student Portal
        </div>
        <nav>
          <ul className="nav-links">
            <li>
              <Link 
                to="/students" 
                className={`nav-link ${location.pathname === '/students' ? 'active' : ''}`}
              >
                Students
              </Link>
            </li>
            <li>
              <Link 
                to="/tasks" 
                className={`nav-link ${location.pathname === '/tasks' ? 'active' : ''}`}
              >
                Tasks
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
                to="/notifications" 
                className={`nav-link ${location.pathname === '/notifications' ? 'active' : ''}`}
              >
                Notifications
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}