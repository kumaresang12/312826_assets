import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const links = [
    { to: '/patients', label: 'Patients', icon: '👥' },
    { to: '/doctors', label: 'Doctors', icon: '🩺' },
    { to: '/appointments', label: 'Appointments', icon: '📅' },
    { to: '/billing', label: 'Billing', icon: '💳' },
  ];
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">🏥 Hospital MS</div>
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