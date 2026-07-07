import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  return (
    <div className="layout">
      <nav className="sidebar">
        <div className="sidebar-title">Manufacturing CRDT</div>
        <ul className="nav-links">
          <li>
            <Link 
              to="/systems" 
              className={`nav-link ${location.pathname === '/systems' ? 'active' : ''}`}
            >
              Systems
            </Link>
          </li>
          <li>
            <Link 
              to="/capabilities" 
              className={`nav-link ${location.pathname === '/capabilities' ? 'active' : ''}`}
            >
              Capabilities
            </Link>
          </li>
          <li>
            <Link 
              to="/personnel" 
              className={`nav-link ${location.pathname === '/personnel' ? 'active' : ''}`}
            >
              Personnel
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