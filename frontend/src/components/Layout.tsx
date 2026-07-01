import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const links = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/orders', label: 'Orders', icon: '📦' },
    { path: '/restaurants', label: 'Restaurants', icon: '🍽️' },
    { path: '/drivers', label: 'Drivers', icon: '🚗' }
  ];
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">🍔 LunchRush</div>
        <nav className="sidebar-nav">
          {links.map(link => (
            <NavLink
              key={link.path}
              to={link.path}
              className={`sidebar-link ${location.pathname.startsWith(link.path) ? 'active' : ''}`}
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