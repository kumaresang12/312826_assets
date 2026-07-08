import { useLocation, useNavigate } from 'react-router-dom'
import { logout } from '../api-client'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()
  const navigate = useNavigate()

  const isAdmin = location.pathname.startsWith('/admin')

  const handleLogout = async () => {
    try {
      await logout()
      navigate('/login')
    } catch (error) {
      console.error('Logout error:', error)
      navigate('/login')
    }
  }

  return (
    <div className="layout">
      <div className="sidebar">
        <h1 className="sidebar-title">Student Portal</h1>
        <nav>
          {isAdmin ? (
            <>
              <a 
                href="/admin/dashboard" 
                className={`nav-link ${location.pathname === '/admin/dashboard' ? 'active' : ''}`}
                onClick={(e) => { e.preventDefault(); navigate('/admin/dashboard'); }}
              >
                Dashboard
              </a>
              <a 
                href="/admin/students" 
                className={`nav-link ${location.pathname === '/admin/students' ? 'active' : ''}`}
                onClick={(e) => { e.preventDefault(); navigate('/admin/students'); }}
              >
                Students
              </a>
              <a 
                href="/admin/uploads" 
                className={`nav-link ${location.pathname === '/admin/uploads' ? 'active' : ''}`}
                onClick={(e) => { e.preventDefault(); navigate('/admin/uploads'); }}
              >
                Uploads
              </a>
              <a 
                href="/admin/reports" 
                className={`nav-link ${location.pathname === '/admin/reports' ? 'active' : ''}`}
                onClick={(e) => { e.preventDefault(); navigate('/admin/reports'); }}
              >
                Reports
              </a>
            </>
          ) : (
            <>
              <a 
                href="/dashboard" 
                className={`nav-link ${location.pathname === '/dashboard' ? 'active' : ''}`}
                onClick={(e) => { e.preventDefault(); navigate('/dashboard'); }}
              >
                Dashboard
              </a>
              <a 
                href="/grades" 
                className={`nav-link ${location.pathname === '/grades' ? 'active' : ''}`}
                onClick={(e) => { e.preventDefault(); navigate('/grades'); }}
              >
                Grades
              </a>
              <a 
                href="/transcript" 
                className={`nav-link ${location.pathname === '/transcript' ? 'active' : ''}`}
                onClick={(e) => { e.preventDefault(); navigate('/transcript'); }}
              >
                Transcript
              </a>
            </>
          )}
          <a 
            href="#" 
            className="nav-link" 
            onClick={(e) => { e.preventDefault(); handleLogout(); }}
          >
            Logout
          </a>
        </nav>
      </div>
      <div className="main-content">
        {children}
      </div>
    </div>
  )
}