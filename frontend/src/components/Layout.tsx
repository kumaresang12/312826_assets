import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const isActive = (path: string) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-title">
          Student Portal
        </div>
        <nav>
          <ul className="nav-links">
            <li>
              <Link 
                to="/students" 
                className={`nav-link ${isActive('/students') ? 'active' : ''}`}
              >
                Students
              </Link>
            </li>
            <li>
              <Link 
                to="/tasks" 
                className={`nav-link ${isActive('/tasks') ? 'active' : ''}`}
              >
                Tasks
              </Link>
            </li>
            <li>
              <Link 
                to="/documents" 
                className={`nav-link ${isActive('/documents') ? 'active' : ''}`}
              >
                Documents
              </Link>
            </li>
          </ul>
        </nav>
      </aside>
      <main className="main">
        {children}
      </main>
    </div>
  )
}