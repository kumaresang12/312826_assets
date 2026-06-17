import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const links = [
    { to: '/pipelines', label: 'Pipelines', icon: '⚡' },
    { to: '/builds', label: 'Builds', icon: '🔨' },
    { to: '/environments', label: 'Environments', icon: '🌐' }
  ];
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-title">DevOps Manager</div>
        <nav className="sidebar-nav">
          {links.map(link => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) => `sidebar-link ${isActive || location.pathname.startsWith(link.to) ? 'active' : ''}`}
            >
              <span className="sidebar-icon">{link.icon}</span>
              {link.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}