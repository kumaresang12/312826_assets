import { useLocation, useNavigate } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()
  const navigate = useNavigate()

  const navItems = [
    { path: '/orders', label: 'Orders' },
    { path: '/products', label: 'Products' },
    { path: '/notifications', label: 'Notifications' }
  ]

  const getPageTitle = () => {
    if (location.pathname.startsWith('/orders')) return 'Order Management'
    if (location.pathname.startsWith('/products')) return 'Product Catalog'
    if (location.pathname.startsWith('/notifications')) return 'Notifications'
    return 'Order Orchestration'
  }

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">OrderFlow</h1>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <button
              key={item.path}
              className={`nav-link ${location.pathname.startsWith(item.path) ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h2 className="topbar-title">{getPageTitle()}</h2>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  )
}