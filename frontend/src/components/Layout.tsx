import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

function Layout({ children }: LayoutProps) {
  const location = useLocation()
  
  const navigation = [
    { name: 'Orders', path: '/orders' },
    { name: 'Vendors', path: '/vendors' },
    { name: 'Deliveries', path: '/deliveries' },
  ]

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Premium Delivery</h1>
        </div>
        <nav className="sidebar-nav">
          {navigation.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`sidebar-link ${location.pathname === item.path ? 'active' : ''}`}
            >
              {item.name}
            </Link>
          ))}
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h1>Food Delivery Management</h1>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  )
}

export default Layout