import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/claims', label: 'Claims', icon: '📋' },
    { path: '/payments', label: 'Payments', icon: '💳' },
  ];
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-title">🛡️ ClaimsHub</div>
        <nav>
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-link ${isActive || (item.path === '/claims' && location.pathname.startsWith('/claims/')) ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}