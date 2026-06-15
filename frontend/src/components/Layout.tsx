import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
const navItems = [
  { section: 'Overview', items: [{ path: '/', label: 'Dashboard', icon: '📊' }] },
  { section: 'Core', items: [
    { path: '/agents', label: 'Agents', icon: '🤖' },
    { path: '/pipelines', label: 'Pipelines', icon: '🔄' },
    { path: '/executions', label: 'Executions', icon: '▶️' },
    { path: '/data-sources', label: 'Data Sources', icon: '💾' },
  ]},
  { section: 'Intelligence', items: [
    { path: '/insights', label: 'Insights', icon: '💡' },
    { path: '/messages', label: 'Messages', icon: '💬' },
    { path: '/workflows', label: 'Workflows', icon: '🔀' },
  ]},
  { section: 'Analytics', items: [
    { path: '/customer-segments', label: 'Customer Segments', icon: '👥' },
    { path: '/models', label: 'ML Models', icon: '🧠' },
    { path: '/analytics', label: 'Analytics', icon: '📈' },
  ]},
  { section: 'System', items: [
    { path: '/audit-logs', label: 'Audit Logs', icon: '📋' },
    { path: '/webhooks', label: 'Webhooks', icon: '🔗' },
    { path: '/settings', label: 'Settings', icon: '⚙️' },
  ]},
];
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const getPageTitle = () => {
    for (const section of navItems) {
      for (const item of section.items) {
        if (item.path === location.pathname || location.pathname.startsWith(item.path + '/')) return item.label;
      }
    }
    return 'Agent Pipeline Analytics';
  };
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <h1>AgentFlow</h1>
          <span>Pipeline Analytics Platform</span>
        </div>
        {navItems.map((section) => (
          <nav key={section.section} className="nav-section">
            <div className="nav-section-title">{section.section}</div>
            {section.items.map((item) => (
              <NavLink key={item.path} to={item.path} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <span>{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
          </nav>
        ))}
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h2 className="topbar-title">{getPageTitle()}</h2>
          <div className="topbar-actions">
            <button className="btn btn-ghost btn-icon">🔔</button>
            <button className="btn btn-ghost btn-icon">👤</button>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}