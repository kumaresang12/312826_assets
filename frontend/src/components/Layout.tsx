import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/applications', label: 'Applications', icon: '📋' },
    { path: '/reviews', label: 'Reviews', icon: '✓' },
    { path: '/users', label: 'Users', icon: '👥' },
    { path: '/business-rules', label: 'Business Rules', icon: '⚙️' },
    { path: '/notifications', label: 'Notifications', icon: '🔔' },
  ];
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">LoanFlow</div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={`sidebar-link ${location.pathname.startsWith(item.path) ? 'active' : ''}`}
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