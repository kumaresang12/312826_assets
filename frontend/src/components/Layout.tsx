import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

const navItems = [
  { section: 'Overview', items: [
    { path: '/', label: 'Dashboard', icon: '📊' },
  ]},
  { section: 'Migration', items: [
    { path: '/waves', label: 'Waves', icon: '🌊' },
    { path: '/applications', label: 'Applications', icon: '📱' },
    { path: '/components', label: 'Components', icon: '🧩' },
    { path: '/tasks', label: 'Tasks', icon: '📋' },
  ]},
  { section: 'Strangler Fig', items: [
    { path: '/feature-flags', label: 'Feature Flags', icon: '🚩' },
    { path: '/testing', label: 'Testing', icon: '🧪' },
  ]},
  { section: 'Quality', items: [
    { path: '/quality', label: 'Quality Gates', icon: '✅' },
    { path: '/decommission', label: 'Decommission', icon: '🗑️' },
    { path: '/dependencies', label: 'Dependencies', icon: '🔗' },
  ]},
  { section: 'Team', items: [
    { path: '/team', label: 'Team Members', icon: '👥' },
    { path: '/training', label: 'Training', icon: '📚' },
  ]},
];

function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const getPageTitle = () => {
    for (const group of navItems) {
      for (const item of group.items) {
        if (item.path === location.pathname) return item.label;
      }
    }
    return 'Dashboard';
  };
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">M</div>
            <span className="sidebar-logo-text">Migration Hub</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          {navItems.map((group) => (
            <div key={group.section} className="nav-section">
              <div className="nav-section-title">{group.section}</div>
              {group.items.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  <span className="nav-link-icon">{item.icon}</span>
                  {item.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">{getPageTitle()}</h1>
          <div className="topbar-actions">
            <button className="btn btn-ghost btn-icon">🔔</button>
            <button className="btn btn-ghost btn-icon">⚙️</button>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}

export default Layout;