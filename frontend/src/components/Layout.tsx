import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const getTitle = () => {
    const path = location.pathname;
    if (path.includes('/dashboard')) return 'Dashboard';
    if (path.includes('/invoices')) return 'Invoices';
    if (path.includes('/vendors')) return 'Vendors';
    if (path.includes('/purchase-orders')) return 'Purchase Orders';
    if (path.includes('/complaints')) return 'Complaints';
    if (path.includes('/customers')) return 'Customers';
    if (path.includes('/supply-chain-events')) return 'Supply Chain Events';
    if (path.includes('/shipments')) return 'Shipments';
    if (path.includes('/inventory-items')) return 'Inventory';
    if (path.includes('/reorder-requests')) return 'Reorder Requests';
    if (path.includes('/suppliers')) return 'Suppliers';
    if (path.includes('/pipeline-executions')) return 'Pipeline Executions';
    if (path.includes('/approval-queue')) return 'Approval Queue';
    if (path.includes('/audit-logs')) return 'Audit Logs';
    if (path.includes('/prompt-templates')) return 'Prompt Templates';
    if (path.includes('/escalation-rules')) return 'Escalation Rules';
    if (path.includes('/metrics')) return 'Metrics';
    if (path.includes('/integrations')) return 'Integrations';
    return 'Agent Pipeline Workflow';
  };
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="logo-icon">⚡</div>
            <span className="logo-text">AgentFlow</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Overview</div>
            <NavLink to="/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">📊</span>Dashboard
            </NavLink>
            <NavLink to="/approval-queue" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">✅</span>Approval Queue
            </NavLink>
          </div>
          <div className="nav-section">
            <div className="nav-section-title">Invoice Processing</div>
            <NavLink to="/invoices" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">📄</span>Invoices
            </NavLink>
            <NavLink to="/vendors" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">🏢</span>Vendors
            </NavLink>
            <NavLink to="/purchase-orders" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">📋</span>Purchase Orders
            </NavLink>
          </div>
          <div className="nav-section">
            <div className="nav-section-title">Complaint Management</div>
            <NavLink to="/complaints" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">💬</span>Complaints
            </NavLink>
            <NavLink to="/customers" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">👥</span>Customers
            </NavLink>
          </div>
          <div className="nav-section">
            <div className="nav-section-title">Supply Chain</div>
            <NavLink to="/supply-chain-events" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">🔔</span>Events
            </NavLink>
            <NavLink to="/shipments" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">🚚</span>Shipments
            </NavLink>
            <NavLink to="/inventory-items" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">📦</span>Inventory
            </NavLink>
            <NavLink to="/reorder-requests" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">🔄</span>Reorder Requests
            </NavLink>
            <NavLink to="/suppliers" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">🤝</span>Suppliers
            </NavLink>
          </div>
          <div className="nav-section">
            <div className="nav-section-title">System</div>
            <NavLink to="/pipeline-executions" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">⚙️</span>Pipelines
            </NavLink>
            <NavLink to="/prompt-templates" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">📝</span>Prompts
            </NavLink>
            <NavLink to="/escalation-rules" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">📈</span>Escalation Rules
            </NavLink>
            <NavLink to="/integrations" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">🔗</span>Integrations
            </NavLink>
            <NavLink to="/audit-logs" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">📜</span>Audit Logs
            </NavLink>
          </div>
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">{getTitle()}</h1>
          <div className="topbar-actions">
            <span style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>System Online</span>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}