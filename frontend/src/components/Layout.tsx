import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: '📊' },
  { path: '/modules', label: 'Modules', icon: '📦' },
  { path: '/tasks', label: 'Tasks', icon: '✅' },
  { path: '/team', label: 'Team', icon: '👥' },
];
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const getPageTitle = () => {
    const item = navItems.find(n => location.pathname.startsWith(n.path));
    return item?.label || 'Migration Tracker';
  };
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">🚀 Migration Tracker</div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-link ${isActive || location.pathname.startsWith(item.path) ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">{getPageTitle()}</h1>
        </header>
        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}