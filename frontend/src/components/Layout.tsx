import { NavLink, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  return (
    <div className="layout">
      <nav className="sidebar">
        <h1>Migration Manager</h1>
        <NavLink 
          to="/modules" 
          className={`nav-link ${location.pathname === '/modules' ? 'active' : ''}`}
        >
          Modules
        </NavLink>
        <NavLink 
          to="/pipelines" 
          className={`nav-link ${location.pathname === '/pipelines' ? 'active' : ''}`}
        >
          Pipelines
        </NavLink>
        <NavLink 
          to="/tasks" 
          className={`nav-link ${location.pathname === '/tasks' ? 'active' : ''}`}
        >
          Tasks
        </NavLink>
      </nav>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}