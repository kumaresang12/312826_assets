import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const links = [
    { path: '/', label: 'Dashboard', icon: '📊' },
    { path: '/orders', label: 'Orders', icon: '🛒' },
    { path: '/restaurants', label: 'Restaurants', icon: '🍽️' },
    { path: '/menu-items', label: 'Menu Items', icon: '🍕' },
    { path: '/subscriptions', label: 'Subscriptions', icon: '💳' },
    { path: '/clusters', label: 'Clusters', icon: '🏢' },
    { path: '/time-slots', label: 'Time Slots', icon: '⏰' }
  ];
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">🍱 LunchBox</div>
        <nav className="sidebar-nav">
          {links.map(link => (
            <NavLink
              key={link.path}
              to={link.path}
              className={`sidebar-link ${location.pathname === link.path ? 'active' : ''}`}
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