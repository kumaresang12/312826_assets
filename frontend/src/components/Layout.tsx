import { useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const isActive = (path: string) => location.pathname === path

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Migration Manager</h1>
        </div>
        <nav className="sidebar-nav">
          <ul>
            <li>
              <a href="/projects" className={isActive('/projects') ? 'active' : ''}>
                Projects
              </a>
            </li>
            <li>
              <a href="/tasks" className={isActive('/tasks') ? 'active' : ''}>
                Tasks
              </a>
            </li>
            <li>
              <a href="/developers" className={isActive('/developers') ? 'active' : ''}>
                Developers
              </a>
            </li>
          </ul>
        </nav>
      </aside>
      <main className="main-content">
        <div className="topbar">
          <h2 className="topbar-title">Laravel to Spring Boot Migration</h2>
        </div>
        <div className="page-content">
          {children}
        </div>
      </main>
    </div>
  )
}

export default Layout