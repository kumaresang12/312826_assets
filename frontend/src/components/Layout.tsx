import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const links = [
    { to: '/', label: 'Dashboard', icon: '📊' },
    { to: '/components', label: 'Components', icon: '🧩' },
    { to: '/test-results', label: 'Test Results', icon: '✅' },
    { to: '/defects', label: 'Defects', icon: '🐛' },
  ];
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-title">Migration Tracker</div>
        <nav className="sidebar-nav">
          {links.map(link => (
            <NavLink key={link.to} to={link.to} className={({ isActive }) => `sidebar-link ${isActive || (link.to !== '/' && location.pathname.startsWith(link.to)) ? 'active' : ''}`}>
              <span>{link.icon}</span>
              <span>{link.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}
export default Layout;