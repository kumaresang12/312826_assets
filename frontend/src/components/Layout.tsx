import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: '📊' },
  { path: '/datasets', label: 'Datasets', icon: '📁' },
  { path: '/validations', label: 'Validations', icon: '✓' },
  { path: '/reconciliations', label: 'Reconciliations', icon: '🔄' },
];
const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/datasets': 'Datasets',
  '/validations': 'Validations',
  '/reconciliations': 'Reconciliations',
};
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const basePath = '/' + location.pathname.split('/')[1];
  const title = pageTitles[basePath] || 'ML Data Pipeline';
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-title">ML Pipeline</div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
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