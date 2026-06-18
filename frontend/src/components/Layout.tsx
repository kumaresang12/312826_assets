import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const links = [
    { to: '/dashboard', label: 'Dashboard', icon: '📊' },
    { to: '/applications', label: 'Applications', icon: '📋' },
    { to: '/documents', label: 'Documents', icon: '📁' }
  ];
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">🏦 LoanPro</div>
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