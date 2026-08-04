import { useLocation, useNavigate } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()
  const navigate = useNavigate()
  
  const isAuthPage = ['/login', '/register'].includes(location.pathname)
  const token = localStorage.getItem('access_token')
  
  if (isAuthPage || !token) {
    return <div>{children}</div>
  }

  const handleLogout = () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    navigate('/login')
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Calculator</h1>
        </div>
        <nav>
          <ul className="sidebar-nav">
            <li className="nav-item">
              <button
                onClick={() => navigate('/calculator')}
                className={`nav-link ${location.pathname === '/calculator' ? 'active' : ''}`}
              >
                Calculator
              </button>
            </li>
            <li className="nav-item">
              <button
                onClick={() => navigate('/history')}
                className={`nav-link ${location.pathname === '/history' ? 'active' : ''}`}
              >
                History
              </button>
            </li>
            <li className="nav-item">
              <button
                onClick={() => navigate('/profile')}
                className={`nav-link ${location.pathname === '/profile' ? 'active' : ''}`}
              >
                Profile
              </button>
            </li>
            <li className="nav-item">
              <button onClick={handleLogout} className="nav-link">
                Logout
              </button>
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