import { useLocation, Link } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()
  
  const navigation = [
    { name: 'Dashboard', href: '/dashboard' },
    { name: 'Applications', href: '/applications' },
    { name: 'Customers', href: '/customers' },
    { name: 'Disbursements', href: '/disbursements' },
    { name: 'Payments', href: '/payments' }
  ]

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h2 className="sidebar-title">Loan Platform</h2>
        </div>
        <nav className="sidebar-nav">
          {navigation.map((item) => (
            <Link
              key={item.name}
              to={item.href}
              className={`nav-link ${location.pathname === item.href ? 'active' : ''}`}
            >
              {item.name}
            </Link>
          ))}
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h1>Personal Loan Management System</h1>
        </div>
        <main className="content">
          {children}
        </main>
      </div>
    </div>
  )
}