import React from 'react';
import { Link, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/waves', label: 'Migration Waves', icon: '🌊' },
    { path: '/components', label: 'Components', icon: '🧩' },
    { path: '/modules', label: 'Module Federation', icon: '🔗' },
  ];

  return (
    <div className="app-layout">
      <div className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-title">Migration Platform</div>
        </div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
            >
              <span>{item.icon}</span> {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="main-content">
        <div className="topbar">
          <h1 className="page-title">
            {navItems.find(item => item.path === location.pathname)?.label || 'Migration Platform'}
          </h1>
        </div>
        <div className="content-area">
          {children}
        </div>
      </div>
    </div>
  );
}