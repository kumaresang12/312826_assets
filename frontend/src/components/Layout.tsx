import { useLocation, Link } from 'react-router-dom'

interface Props {
  children: React.ReactNode;
}

export default function Layout({ children }: Props) {
  const location = useLocation();

  return (
    <div className="layout">
      <nav className="sidebar">
        <div className="sidebar-title">LendFlow</div>
        <Link 
          to="/dashboard" 
          className={`nav-link ${location.pathname === '/dashboard' ? 'active' : ''}`}
        >
          Dashboard
        </Link>
        <Link 
          to="/loans" 
          className={`nav-link ${location.pathname.startsWith('/loans') ? 'active' : ''}`}
        >
          Loans
        </Link>
        <Link 
          to="/customers" 
          className={`nav-link ${location.pathname.startsWith('/customers') ? 'active' : ''}`}
        >
          Customers
        </Link>
        <Link 
          to="/documents" 
          className={`nav-link ${location.pathname.startsWith('/documents') ? 'active' : ''}`}
        >
          Documents
        </Link>
        <Link 
          to="/payments" 
          className={`nav-link ${location.pathname.startsWith('/payments') ? 'active' : ''}`}
        >
          Payments
        </Link>
      </nav>
      <main className="main-content">
        <div className="topbar">
          <h1>Loan Management Platform</h1>
        </div>
        {children}
      </main>
    </div>
  )
}