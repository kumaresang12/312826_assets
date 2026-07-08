import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Migration Tracker</h1>
        </div>
        <nav className="sidebar-nav">
          <Link to="/projects" className={`nav-link ${location.pathname === '/projects' ? 'active' : ''}`}>
            Projects
          </Link>
          <Link to="/components" className={`nav-link ${location.pathname === '/components' ? 'active' : ''}`}>
            Components
          </Link>
          <Link to="/tasks" className={`nav-link ${location.pathname === '/tasks' ? 'active' : ''}`}>
            Tasks
          </Link>
        </nav>
      </div>
      <main className="main">
        {children}
      </main>
    </div>
  )
}