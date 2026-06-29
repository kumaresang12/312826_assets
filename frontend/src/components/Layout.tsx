import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { to: '/', label: 'Dashboard', icon: '📊' },
    { to: '/modules', label: 'Modules', icon: '📦' },
    { to: '/test-cases', label: 'Test Cases', icon: '🧪' },
    { to: '/defects', label: 'Defects', icon: '🐛' },
  ];
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-title">Migration QA</div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `sidebar-link ${isActive || (item.to === '/' && location.pathname === '/') ? 'active' : ''}`
              }
              end={item.to === '/'}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}