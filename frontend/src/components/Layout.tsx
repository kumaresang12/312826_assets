import { NavLink, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
export default function Layout({ children }: { children: ReactNode }) {
  const location = useLocation()
  const getTitle = () => {
    const path = location.pathname
    if (path === '/') return 'Dashboard'
    if (path.startsWith('/customers')) return 'Customers'
    if (path.startsWith('/applications')) return 'Loan Applications'
    if (path.startsWith('/risk-assessments')) return 'Risk Assessments'
    if (path.startsWith('/approvals')) return 'Approvals'
    if (path.startsWith('/disbursements')) return 'Disbursements'
    if (path.startsWith('/loans')) return 'Loans'
    if (path.startsWith('/payments')) return 'Payments'
    if (path.startsWith('/emi-schedules')) return 'EMI Schedules'
    if (path.startsWith('/notifications')) return 'Notifications'
    if (path.startsWith('/reports')) return 'Reports'
    if (path.startsWith('/audit-logs')) return 'Audit Logs'
    if (path.startsWith('/users')) return 'Users'
    return 'Loan Management'
  }
  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <h1>LoanFlow</h1>
          <span>Management System</span>
        </div>
        <nav>
          <div className="nav-section">
            <div className="nav-section-title">Main</div>
            <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">📊</span> Dashboard
            </NavLink>
            <NavLink to="/customers" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">👥</span> Customers
            </NavLink>
            <NavLink to="/applications" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">📝</span> Applications
            </NavLink>
          </div>
          <div className="nav-section">
            <div className="nav-section-title">Processing</div>
            <NavLink to="/risk-assessments" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">⚠️</span> Risk Assessments
            </NavLink>
            <NavLink to="/approvals" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">✅</span> Approvals
            </NavLink>
            <NavLink to="/disbursements" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">💸</span> Disbursements
            </NavLink>
          </div>
          <div className="nav-section">
            <div className="nav-section-title">Portfolio</div>
            <NavLink to="/loans" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">🏦</span> Loans
            </NavLink>
            <NavLink to="/emi-schedules" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">📅</span> EMI Schedules
            </NavLink>
            <NavLink to="/payments" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">💳</span> Payments
            </NavLink>
          </div>
          <div className="nav-section">
            <div className="nav-section-title">Admin</div>
            <NavLink to="/notifications" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">🔔</span> Notifications
            </NavLink>
            <NavLink to="/reports/portfolio" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">📈</span> Reports
            </NavLink>
            <NavLink to="/audit-logs" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">📋</span> Audit Logs
            </NavLink>
            <NavLink to="/users" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">👤</span> Users
            </NavLink>
          </div>
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h2 className="topbar-title">{getTitle()}</h2>
          <div className="topbar-actions">
            <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Admin User</span>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  )
}