import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
const navItems = [
  { to: '/', label: 'Dashboard', icon: '📊' },
  { to: '/documents', label: 'Documents', icon: '📄' },
  { to: '/extractions', label: 'Extractions', icon: '🔍' },
  { to: '/validation-rules', label: 'Validation Rules', icon: '✓' },
  { to: '/pipelines', label: 'Pipelines', icon: '⚙️' },
  { to: '/executions', label: 'Executions', icon: '▶️' },
  { to: '/agents', label: 'Agents', icon: '🤖' },
  { to: '/integrations', label: 'Integrations', icon: '🔗' },
  { to: '/workflows', label: 'Workflows', icon: '🔄' },
  { to: '/workflow-executions', label: 'Workflow Runs', icon: '📈' },
  { to: '/templates', label: 'Templates', icon: '📋' },
];
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const getPageTitle = () => {
    const path = location.pathname;
    const item = navItems.find(n => path === n.to || (n.to !== '/' && path.startsWith(n.to)));
    return item?.label || 'Dashboard';
  };
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="logo-icon">DP</div>
            <span className="logo-text">DocProcess</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Main</div>
            {navItems.slice(0, 6).map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `nav-link ${isActive && (item.to === '/' ? location.pathname === '/' : true) ? 'active' : ''}`}
                end={item.to === '/'}
              >
                <span>{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
          </div>
          <div className="nav-section">
            <div className="nav-section-title">Configuration</div>
            {navItems.slice(6).map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <span>{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">{getPageTitle()}</h1>
          <div className="topbar-actions">
            <span style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
            </span>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}