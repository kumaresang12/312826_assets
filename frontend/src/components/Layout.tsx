import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
const navItems = [
  { label: 'Dashboard', path: '/', icon: '📊' },
  { label: 'Applications', path: '/applications', icon: '📝' },
  { label: 'Risk Assessments', path: '/risk-assessments', icon: '⚠️' },
  { label: 'Approvals', path: '/approvals', icon: '✅' },
  { label: 'Disbursements', path: '/disbursements', icon: '💰' },
  { label: 'Loans', path: '/loans', icon: '🏦' },
  { label: 'Reminders', path: '/reminders', icon: '🔔' },
  { label: 'Audit Logs', path: '/audit-logs', icon: '📋' },
  { label: 'Users', path: '/users', icon: '👥' },
  { label: 'Notifications', path: '/notifications', icon: '📬' },
];
const reportItems = [
  { label: 'Disbursement Report', path: '/reports/disbursement', icon: '📈' },
  { label: 'Collection Report', path: '/reports/collection', icon: '📉' },
  { label: 'Risk Analysis', path: '/reports/risk', icon: '🎯' },
];
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/') return 'Dashboard';
    const item = [...navItems, ...reportItems].find(i => path.startsWith(i.path) && i.path !== '/');
    return item?.label || 'Loan Management';
  };
  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <h1>LoanFlow</h1>
          <span>Management System</span>
        </div>
        <nav className="nav-section">
          <div className="nav-section-title">Main</div>
          {navItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-link ${isActive && item.path === location.pathname ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <nav className="nav-section">
          <div className="nav-section-title">Reports</div>
          {reportItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h2 className="topbar-title">{getPageTitle()}</h2>
          <div className="topbar-actions">
            <NavLink to="/notifications" className="icon-btn">🔔</NavLink>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}