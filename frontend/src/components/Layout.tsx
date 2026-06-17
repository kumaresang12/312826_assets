import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const links = [
    { to: '/dashboard', label: 'Dashboard', icon: '📊' },
    { to: '/claims', label: 'Claims', icon: '📋' },
    { to: '/assessments', label: 'Assessments', icon: '🔍' },
    { to: '/settlements', label: 'Settlements', icon: '💰' },
    { to: '/policyholders', label: 'Policyholders', icon: '👥' },
    { to: '/users', label: 'Users', icon: '👤' },
  ];
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">🏢 Claims System</div>
        <nav className="sidebar-nav">
          {links.map(link => (
            <NavLink
              key={link.to}
              to={link.to}
              className={`sidebar-link ${location.pathname.startsWith(link.to) ? 'active' : ''}`}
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