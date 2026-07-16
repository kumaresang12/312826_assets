import { useLocation, useNavigate } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()
  const navigate = useNavigate()

  const navItems = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/test-suites', label: 'Test Suites' },
    { path: '/executions', label: 'Executions' },
    { path: '/framework-config', label: 'Framework Config' }
  ]

  const currentPageTitle = navItems.find(item => location.pathname.startsWith(item.path))?.label || 'API Testing Framework'

  return (
    <div className="layout">
      <aside className="sidebar">
        <h1 className="sidebar-title">API Testing</h1>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <button
              key={item.path}
              className={`nav-item ${location.pathname.startsWith(item.path) ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">{currentPageTitle}</h1>
        </header>
        <div className="content">
          {children}
        </div>
      </main>
    </div>
  )
}