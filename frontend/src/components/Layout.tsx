import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const links = [
    { to: '/dashboard', label: 'Dashboard', icon: '📊' },
    { to: '/routes', label: 'Routes', icon: '🛤️' },
    { to: '/team', label: 'Team', icon: '👥' },
    { to: '/incidents', label: 'Incidents', icon: '⚠️' }
  ];
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-title">Migration Tracker</div>
        <nav className="sidebar-nav">
          {links.map(link => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) => `sidebar-link ${isActive || location.pathname.startsWith(link.to) ? 'active' : ''}`}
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