import { NavLink, useLocation } from 'react-router-dom';
import React from 'react';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { path: '/calculator', label: 'Basic', icon: '🔢' },
    { path: '/scientific', label: 'Scientific', icon: '📐' },
    { path: '/loan', label: 'Loan', icon: '🏠' },
    { path: '/compound-interest', label: 'Interest', icon: '📈' },
    { path: '/roi', label: 'ROI', icon: '💰' },
    { path: '/history', label: 'History', icon: '📋' },
    { path: '/memory', label: 'Memory', icon: '💾' },
    { path: '/settings', label: 'Settings', icon: '⚙️' }
  ];
  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-logo">🧮 Calculator</div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}