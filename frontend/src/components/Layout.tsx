import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const navItems = [
    { path: '/customers', label: 'Customers' },
    { path: '/notifications', label: 'Notifications' },
    { path: '/audit-logs', label: 'Audit Logs' }
  ]

  return (
    <div className="app-layout">
      <nav className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Customer Portal</h1>
        </div>
        <div className="sidebar-nav">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`sidebar-link ${location.pathname === item.path ? 'active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </nav>
      <div className="main-content">
        <div className="topbar">
          <h2 className="page-title">Customer Registration Management</h2>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  )
}