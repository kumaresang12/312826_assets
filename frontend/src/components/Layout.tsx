import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const navItems = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/incidents', label: 'Incidents' },
    { path: '/kb-drafts', label: 'KB Drafts' }
  ]

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">KB Generator</h1>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        <div className="topbar">
          <h1 className="page-title">
            {location.pathname === '/dashboard' && 'Dashboard'}
            {location.pathname === '/incidents' && 'Incidents'}
            {location.pathname === '/kb-drafts' && 'KB Drafts'}
          </h1>
        </div>
        <div className="content">
          {children}
        </div>
      </main>
    </div>
  )
}