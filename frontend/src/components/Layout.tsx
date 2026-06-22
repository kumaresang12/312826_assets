import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { to: '/', label: 'Dashboard', icon: '📊' },
    { to: '/appointments', label: 'Appointments', icon: '📅' },
    { to: '/providers', label: 'Providers', icon: '👨‍⚕️' },
    { to: '/patients', label: 'Patients', icon: '👥' },
  ];
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-title">🏥 Hospital MS</div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => `nav-link ${isActive || (item.to !== '/' && location.pathname.startsWith(item.to)) ? 'active' : ''}`}>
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