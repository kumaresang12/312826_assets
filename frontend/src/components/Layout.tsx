import { useLocation, useNavigate } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()
  const navigate = useNavigate()

  const navItems = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Customers', path: '/customers' },
    { label: 'Applications', path: '/applications' },
    { label: 'Loans', path: '/loans' },
    { label: 'Payments', path: '/payments' }
  ]

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/dashboard': return 'Dashboard'
      case '/customers': return 'Customer Management'
      case '/applications': return 'Loan Applications'
      case '/loans': return 'Active Loans'
      case '/payments': return 'Payment History'
      default: return 'Loan Management System'
    }
  }

  return (
    <div className="layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <h2 className="sidebar-title">LoanMS</h2>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <button
              key={item.path}
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h1>{getPageTitle()}</h1>
        </div>
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  )
}