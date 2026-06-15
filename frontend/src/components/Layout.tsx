import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { path: '/', label: 'Dashboard', icon: '📊' },
    { path: '/test-cases', label: 'Test Cases', icon: '🧪' },
    { path: '/page-objects', label: 'Page Objects', icon: '📄' },
    { path: '/locators', label: 'Locators', icon: '🎯' },
    { path: '/executions', label: 'Executions', icon: '▶️' },
    { path: '/parity', label: 'Parity Validation', icon: '⚖️' },
    { path: '/defects', label: 'Defects', icon: '🐛' },
    { path: '/milestones', label: 'Milestones', icon: '🏁' },
    { path: '/team', label: 'Team', icon: '👥' },
    { path: '/reports', label: 'Reports', icon: '📈' },
  ];
  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">🔄</div>
            <span>Migration Hub</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Navigation</div>
            {navItems.map(item => (
              <NavLink
                key={item.path}
                to={item.path}
                className={`nav-link ${location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path)) ? 'active' : ''}`}
              >
                <span className="nav-icon">{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}