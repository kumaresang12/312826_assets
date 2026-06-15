import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

const navItems = [
  { path: '/', label: 'Dashboard', icon: '📊' },
  { path: '/waves', label: 'Waves', icon: '🌊' },
  { path: '/components', label: 'Components', icon: '🧩' },
  { path: '/quality-gates', label: 'Quality Gates', icon: '✅' },
  { path: '/team', label: 'Team', icon: '👥' },
  { path: '/defects', label: 'Defects', icon: '🐛' },
  { path: '/performance', label: 'Performance', icon: '⚡' },
  { path: '/test-results', label: 'Test Results', icon: '🧪' },
  { path: '/rollbacks', label: 'Rollbacks', icon: '↩️' },
  { path: '/budget', label: 'Budget', icon: '💰' },
  { path: '/escalations', label: 'Escalations', icon: '🚨' },
];

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const currentPage = navItems.find(item => item.path === location.pathname)?.label || 'Dashboard';
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="logo-icon">MT</div>
            <span className="logo-text">Migration Tracker</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Navigation</div>
            {navItems.map(item => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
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
          <h1 className="topbar-title">{currentPage}</h1>
          <div className="topbar-actions">
            <span style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>Angular → React Migration</span>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}