import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
const navItems = [
  { path: '/', label: 'Dashboard', icon: '📊' },
  { path: '/test-cases', label: 'Test Cases', icon: '🧪' },
  { path: '/page-objects', label: 'Page Objects', icon: '📦' },
  { path: '/test-executions', label: 'Test Executions', icon: '▶️' },
  { path: '/defects', label: 'Defects', icon: '🐛' },
  { path: '/parity-validations', label: 'Parity Validations', icon: '⚖️' },
  { path: '/team', label: 'Team', icon: '👥' },
  { path: '/training', label: 'Training', icon: '📚' },
  { path: '/documentation', label: 'Documentation', icon: '📄' },
  { path: '/meetings', label: 'Meetings', icon: '📅' },
];
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const currentPath = location.pathname;
  const getTitle = () => {
    const item = navItems.find(n => currentPath === n.path || (n.path !== '/' && currentPath.startsWith(n.path)));
    return item?.label || 'Dashboard';
  };
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="logo-icon">M</div>
            <div className="logo-text">Migration<span>Hub</span></div>
          </div>
        </div>
        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Navigation</div>
            {navItems.map(item => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `nav-link ${isActive || (item.path !== '/' && currentPath.startsWith(item.path)) ? 'active' : ''}`}
                end={item.path === '/'}
              >
                <span className="nav-icon">{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">{getTitle()}</h1>
          <div className="topbar-actions">
            <span style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>Playwright → Selenium</span>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}