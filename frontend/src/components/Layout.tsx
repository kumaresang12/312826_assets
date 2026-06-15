import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  const navItems = [
    { section: 'Overview', items: [{ label: 'Dashboard', path: '/', icon: '📊' }] },
    { section: 'Invoice Processing', items: [
      { label: 'Invoices', path: '/invoices', icon: '📄' },
      { label: 'Vendors', path: '/vendors', icon: '🏢' },
      { label: 'Purchase Orders', path: '/purchase-orders', icon: '📦' }
    ]},
    { section: 'Complaint Handling', items: [
      { label: 'Complaints', path: '/complaints', icon: '📝' },
      { label: 'Customers', path: '/customers', icon: '👥' }
    ]},
    { section: 'Supply Chain', items: [
      { label: 'Events', path: '/supply-chain', icon: '⚡' },
      { label: 'Shipments', path: '/shipments', icon: '🚚' },
      { label: 'Inventory', path: '/inventory', icon: '📦' },
      { label: 'Suppliers', path: '/suppliers', icon: '🏭' }
    ]},
    { section: 'Workflows', items: [
      { label: 'Approvals', path: '/approvals', icon: '✅' },
      { label: 'Executions', path: '/executions', icon: '⚙️' }
    ]},
    { section: 'Configuration', items: [
      { label: 'Prompt Templates', path: '/prompt-templates', icon: '📋' },
      { label: 'Escalation Rules', path: '/escalation-rules', icon: '📈' },
      { label: 'Integrations', path: '/integrations', icon: '🔗' },
      { label: 'Users', path: '/users', icon: '👤' }
    ]},
    { section: 'System', items: [{ label: 'Audit Logs', path: '/audit-logs', icon: '📜' }] }
  ];
  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <span className="sidebar-logo-icon">🤖</span>
            <span>AgentFlow</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(section => (
            <div key={section.section} className="nav-section">
              <div className="nav-section-title">{section.section}</div>
              {section.items.map(item => (
                <div
                  key={item.path}
                  className={`nav-link ${isActive(item.path) ? 'active' : ''}`}
                  onClick={() => navigate(item.path)}
                >
                  <span className="nav-icon">{item.icon}</span>
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">Agent Pipeline Workflow</h1>
          <div className="topbar-actions">
            <button className="btn btn-secondary btn-sm">🔔</button>
            <button className="btn btn-secondary btn-sm">⚙️</button>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}