import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: '📊' },
  { path: '/applications', label: 'Applications', icon: '📱' },
  { path: '/waves', label: 'Waves', icon: '🌊' },
  { path: '/deployments', label: 'Deployments', icon: '🚀' },
  { path: '/validations', label: 'Validations', icon: '✓' }
];
const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/applications': 'Applications',
  '/waves': 'Migration Waves',
  '/deployments': 'Deployments',
  '/validations': 'Validations'
};
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const basePath = '/' + location.pathname.split('/')[1];
  const title = pageTitles[basePath] || 'Cloud Migration Tracker';
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1>☁️ Migration Tracker</h1>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink key={item.path} to={item.path} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h2>{title}</h2>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}