import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  return (
    <div className="layout">
      <nav className="sidebar">
        <h1 className="sidebar-title">Loan Manager</h1>
        <Link to="/customers" className={`nav-link ${location.pathname === '/customers' ? 'active' : ''}`}>
          Customers
        </Link>
        <Link to="/applications" className={`nav-link ${location.pathname === '/applications' ? 'active' : ''}`}>
          Applications
        </Link>
        <Link to="/loans" className={`nav-link ${location.pathname === '/loans' ? 'active' : ''}`}>
          Loans
        </Link>
        <Link to="/payments" className={`nav-link ${location.pathname === '/payments' ? 'active' : ''}`}>
          Payments
        </Link>
      </nav>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}