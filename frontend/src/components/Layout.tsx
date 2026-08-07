import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/tickets', label: 'Tickets', icon: '🎫' },
    { path: '/agents', label: 'Agents', icon: '👥' },
    { path: '/customers', label: 'Customers', icon: '🏢' },
    { path: '/categories', label: 'Categories', icon: '📁' },
  ];
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">🎟️ Support Desk</div>
        <ul className="sidebar-nav">
          {navItems.map((item) => (
            <li key={item.path}>
              <NavLink to={item.path} className={location.pathname.startsWith(item.path) ? 'active' : ''}>
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}