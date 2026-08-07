import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: '📊' },
    { to: '/tenants', label: 'Tenants', icon: '🏢' },
    { to: '/invoices', label: 'Invoices', icon: '📄' },
    { to: '/payments', label: 'Payments', icon: '💳' },
  ];
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-title">Billing System</div>
        <nav>
          {navItems.map(item => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => `nav-link ${isActive || (item.to !== '/dashboard' && location.pathname.startsWith(item.to)) ? 'active' : ''}`}>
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