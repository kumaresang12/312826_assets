import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation()

  return (
    <div className="layout">
      <aside className="sidebar">
        <h1 className="sidebar-title">Product Manager</h1>
        <nav>
          <Link 
            to="/products" 
            className={`nav-link ${location.pathname === '/products' ? 'active' : ''}`}
          >
            Products
          </Link>
          <Link 
            to="/categories" 
            className={`nav-link ${location.pathname === '/categories' ? 'active' : ''}`}
          >
            Categories
          </Link>
          <Link 
            to="/inventory" 
            className={`nav-link ${location.pathname === '/inventory' ? 'active' : ''}`}
          >
            Inventory
          </Link>
        </nav>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}

export default Layout