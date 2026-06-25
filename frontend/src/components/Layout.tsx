import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const links = [
    { to: '/jobs', label: 'Jobs', icon: '📋' },
    { to: '/executions', label: 'Executions', icon: '▶️' },
    { to: '/metrics', label: 'Metrics', icon: '📊' },
  ];
  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-title">Batch Platform</div>
        <nav className="sidebar-nav">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `sidebar-link ${isActive || location.pathname.startsWith(link.to) ? 'active' : ''}`
              }
            >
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