import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
const navItems = [
  { path: '/', label: 'Dashboard', icon: '📊' },
  { path: '/components', label: 'Components', icon: '🧩' },
  { path: '/defects', label: 'Defects', icon: '🐛' },
  { path: '/quality-gates', label: 'Quality Gates', icon: '✅' },
];
const pageTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/components': 'Components',
  '/defects': 'Defects',
  '/quality-gates': 'Quality Gates',
};
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const basePath = '/' + location.pathname.split('/').filter(Boolean)[0] || '/';
  const title = pageTitles[basePath] || 'Migration Tracker';
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-title">Migration Tracker</div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-link ${isActive && location.pathname === item.path ? 'active' : ''}`}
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