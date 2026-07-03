import { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'

interface LayoutProps {
  children: ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const isActive = (path: string) => location.pathname === path

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Hospital Billing</h1>
        </div>
        <nav className="sidebar-nav">
          <Link to="/dashboard" className={`nav-item ${isActive('/dashboard') ? 'active' : ''}`}>
            Dashboard
          </Link>
          <Link to="/patients" className={`nav-item ${isActive('/patients') ? 'active' : ''}`}>
            Patients
          </Link>
          <Link to="/invoices" className={`nav-item ${isActive('/invoices') ? 'active' : ''}`}>
            Invoices
          </Link>
          <Link to="/claims" className={`nav-item ${isActive('/claims') ? 'active' : ''}`}>
            Claims
          </Link>
        </nav>
      </aside>
      <main className="main-content">
        <div className="topbar">
          <h2 className="page-title">
            {location.pathname === '/dashboard' && 'Dashboard'}
            {location.pathname === '/patients' && 'Patients'}
            {location.pathname === '/invoices' && 'Invoices'}
            {location.pathname === '/claims' && 'Claims'}
            {location.pathname.includes('/patients/') && 'Patient Details'}
            {location.pathname.includes('/invoices/') && 'Invoice Details'}
            {location.pathname.includes('/claims/') && 'Claim Details'}
          </h2>
        </div>
        <div className="content">
          {children}
        </div>
      </main>
    </div>
  )
}