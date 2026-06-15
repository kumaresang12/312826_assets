import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
const navItems = [
  { path: '/', label: 'Dashboard', icon: '📊' },
  { path: '/waves', label: 'Waves', icon: '🌊' },
  { path: '/components', label: 'Components', icon: '🧩' },
  { path: '/testing', label: 'Testing', icon: '🧪' },
  { path: '/defects', label: 'Defects', icon: '🐛' },
  { path: '/metrics', label: 'Metrics', icon: '📈' },
  { path: '/team', label: 'Team', icon: '👥' },
  { path: '/rollbacks', label: 'Rollbacks', icon: '↩️' },
  { path: '/budget', label: 'Budget', icon: '💰' },
  { path: '/gates', label: 'Validation Gates', icon: '🚦' },
];
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const getPageTitle = () => {
    const item = navItems.find(n => n.path === location.pathname || (n.path !== '/' && location.pathname.startsWith(n.path)));
    return item?.label || 'Migration Platform';
  };
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <h1>MigrationHub</h1>
          <span>Angular → React</span>
        </div>
        <nav className="nav-section">
          <div className="nav-section-title">Navigation</div>
          {navItems.map(item => (
            <NavLink key={item.path} to={item.path} className={({ isActive }) => `nav-link ${isActive || (item.path !== '/' && location.pathname.startsWith(item.path)) ? 'active' : ''}`}>
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h2>{getPageTitle()}</h2>
          <div className="topbar-actions">
            <span style={{ color: 'var(--text-muted)', fontSize: '14px' }}>v1.0.0</span>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}