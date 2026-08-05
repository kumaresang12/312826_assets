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
    { path: '/supervisor', label: 'Supervisor Review', icon: '👁️' },
    { path: '/agents', label: 'Agents', icon: '👤' },
    { path: '/products', label: 'Products', icon: '📦' },
  ];
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-title">Support Portal</div>
        <ul className="sidebar-nav">
          {navItems.map(item => (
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