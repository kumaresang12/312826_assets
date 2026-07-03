import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation();

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Product Sync</h1>
        </div>
        <nav className="sidebar-nav">
          <ul>
            <li>
              <Link 
                to="/products" 
                className={location.pathname === '/products' ? 'active' : ''}
              >
                Products
              </Link>
            </li>
            <li>
              <Link 
                to="/categories" 
                className={location.pathname === '/categories' ? 'active' : ''}
              >
                Categories
              </Link>
            </li>
            <li>
              <Link 
                to="/inventory" 
                className={location.pathname === '/inventory' ? 'active' : ''}
              >
                Inventory
              </Link>
            </li>
            <li>
              <Link 
                to="/warehouses" 
                className={location.pathname === '/warehouses' ? 'active' : ''}
              >
                Warehouses
              </Link>
            </li>
            <li>
              <Link 
                to="/sync" 
                className={location.pathname === '/sync' ? 'active' : ''}
              >
                Sync
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="main-content">
        <div className="top-bar">
          <h2>Product Management System</h2>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  )
}

export default Layout