import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: '📊' },
  { path: '/modules', label: 'Modules', icon: '📦' },
  { path: '/defects', label: 'Defects', icon: '🐛' },
  { path: '/quality', label: 'Quality Metrics', icon: '📈' },
];
const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/modules': 'Migration Modules',
  '/defects': 'Defects',
  '/quality': 'Quality Metrics',
};
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const basePath = '/' + location.pathname.split('/')[1];
  const title = pageTitles[basePath] || 'Migration Tracker';
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">🔄 Migration Tracker</div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink key={item.path} to={item.path} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h1>{title}</h1>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}