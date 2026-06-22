import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const navItems = [
    { label: 'Dashboard', path: '/', icon: '📊' },
    { label: 'Services', path: '/services', icon: '🔧' },
    { label: 'Tasks', path: '/tasks', icon: '📋' },
    { label: 'Contracts', path: '/contracts', icon: '📄' }
  ];
  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };
  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <h1>Migration Hub</h1>
          <span>Java → Django</span>
        </div>
        <ul className="nav-links">
          {navItems.map(item => (
            <li key={item.path} className={`nav-link ${isActive(item.path) ? 'active' : ''}`} onClick={() => navigate(item.path)}>
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </li>
          ))}
        </ul>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}