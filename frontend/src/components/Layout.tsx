import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

const navItems = [
  { path: '/', label: 'Dashboard', icon: '📊' },
  { path: '/playwright-tests', label: 'Playwright Tests', icon: '🎭' },
  { path: '/page-objects', label: 'Page Objects', icon: '📦' },
  { path: '/selenium-tests', label: 'Selenium Tests', icon: '🔬' },
  { path: '/executions', label: 'Executions', icon: '▶️' },
  { path: '/defects', label: 'Defects', icon: '🐛' },
  { path: '/parity', label: 'Parity Validations', icon: '⚖️' },
  { path: '/team', label: 'Team', icon: '👥' },
  { path: '/documentation', label: 'Documentation', icon: '📚' },
];

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">M</div>
          <span className="sidebar-logo-text">Migration Hub</span>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => 
                `nav-link ${isActive || (item.path !== '/' && location.pathname.startsWith(item.path)) ? 'active' : ''}`
              }
              end={item.path === '/'}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}