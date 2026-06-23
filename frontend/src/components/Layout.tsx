import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { path: '/', label: 'Dashboard', icon: '📊' },
    { path: '/waves', label: 'Waves', icon: '🌊' },
    { path: '/components', label: 'Components', icon: '🧩' },
    { path: '/quality-reports', label: 'Quality Reports', icon: '📋' }
  ];
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-title">Migration Tracker</div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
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