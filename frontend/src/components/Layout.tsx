import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const isActive = (path: string) => {
    if (path === '/dashboard') return location.pathname === '/dashboard'
    return location.pathname.startsWith(path)
  }

  return (
    <div className="layout">
      <div className="sidebar">
        <h1>Migration Validation</h1>
        <nav>
          <Link to="/dashboard" className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}>
            Dashboard
          </Link>
          <Link to="/services" className={`nav-link ${isActive('/services') ? 'active' : ''}`}>
            Services
          </Link>
          <Link to="/parallel-runs" className={`nav-link ${isActive('/parallel-runs') ? 'active' : ''}`}>
            Parallel Runs
          </Link>
          <Link to="/defects" className={`nav-link ${isActive('/defects') ? 'active' : ''}`}>
            Defects
          </Link>
        </nav>
      </div>
      <div className="main-content">
        {children}
      </div>
    </div>
  )
}