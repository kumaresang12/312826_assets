import { NavLink, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-title">Project Management</div>
        <nav>
          <NavLink to="/projects" className={`nav-link ${location.pathname === '/projects' ? 'active' : ''}`}>
            Projects
          </NavLink>
          <NavLink to="/tasks" className={`nav-link ${location.pathname === '/tasks' ? 'active' : ''}`}>
            Tasks
          </NavLink>
          <NavLink to="/documents" className={`nav-link ${location.pathname === '/documents' ? 'active' : ''}`}>
            Documents
          </NavLink>
          <NavLink to="/users" className={`nav-link ${location.pathname === '/users' ? 'active' : ''}`}>
            Users
          </NavLink>
        </nav>
      </div>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}