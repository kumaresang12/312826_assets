import React from 'react';
import { Link, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  const navSections = [
    { title: 'Overview', items: [{ path: '/dashboard', icon: '📊', label: 'Dashboard' }] },
    { title: 'Operations', items: [
      { path: '/customers', icon: '👥', label: 'Customers' },
      { path: '/loan-applications', icon: '📝', label: 'Applications' },
      { path: '/loans', icon: '💳', label: 'Loans' },
    ]},
    { title: 'Processing', items: [
      { path: '/risk-assessments', icon: '⚡', label: 'Risk Assessment' },
      { path: '/credit-scores', icon: '📈', label: 'Credit Scores' },
      { path: '/approval-workflows', icon: '✅', label: 'Approvals' },
      { path: '/approval-rules', icon: '⚙️', label: 'Approval Rules' },
    ]},
    { title: 'Finance', items: [
      { path: '/disbursements', icon: '💸', label: 'Disbursements' },
      { path: '/beneficiaries', icon: '🏦', label: 'Beneficiaries' },
      { path: '/emi-schedules', icon: '📅', label: 'EMI Schedules' },
      { path: '/emi-payments', icon: '💰', label: 'EMI Payments' },
    ]},
    { title: 'Reports', items: [
      { path: '/reports/summary', icon: '📋', label: 'Summary' },
      { path: '/reports/loan-portfolio', icon: '📁', label: 'Portfolio' },
      { path: '/reports/delinquency', icon: '⚠️', label: 'Delinquency' },
    ]},
    { title: 'System', items: [
      { path: '/notifications', icon: '🔔', label: 'Notifications' },
      { path: '/audit-logs', icon: '📜', label: 'Audit Logs' },
    ]},
  ];
  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="logo-icon">💼</div>
            <span>LoanPro</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          {navSections.map(section => (
            <div key={section.title} className="nav-section">
              <div className="nav-section-title">{section.title}</div>
              {section.items.map(item => (
                <Link key={item.path} to={item.path} className={`nav-link ${isActive(item.path) ? 'active' : ''}`}>
                  <span className="nav-icon">{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <div className="topbar-title">Personal Loan Management</div>
          <div className="topbar-actions">
            <button className="btn btn-secondary btn-sm">🔍 Search</button>
            <button className="btn btn-secondary btn-sm">🔔</button>
            <button className="btn btn-secondary btn-sm">👤 Admin</button>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}