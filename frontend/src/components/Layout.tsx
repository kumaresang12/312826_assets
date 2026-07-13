import { NavLink, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation()

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <h1 className="sidebar-title">Library</h1>
        <nav>
          <ul className="sidebar-nav">
            <li className="nav-item">
              <NavLink 
                to="/dashboard" 
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                Dashboard
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink 
                to="/authors" 
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                Authors
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink 
                to="/books" 
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                Books
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink 
                to="/logout" 
                className="nav-link"
              >
                Logout
              </NavLink>
            </li>
          </ul>
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h2 className="topbar-title">
            {location.pathname === '/dashboard' && 'Dashboard'}
            {location.pathname === '/authors' && 'Authors Management'}
            {location.pathname.startsWith('/authors/') && 'Author Details'}
            {location.pathname === '/books' && 'Books Management'}
            {location.pathname.startsWith('/books/') && 'Book Details'}
          </h2>
        </header>
        <div className="page-content">
          {children}
        </div>
      </main>
    </div>
  )
}

export default Layout