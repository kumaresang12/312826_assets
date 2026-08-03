import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const navItems = [
    { label: 'Dashboard', path: '/', icon: '📊' },
    { label: 'Modules', path: '/modules', icon: '📦' },
    { label: 'Deployments', path: '/deployments', icon: '🚀' },
  ];
  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">Migration Tracker</div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <button
              key={item.path}
              className={`sidebar-link ${isActive(item.path) ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}