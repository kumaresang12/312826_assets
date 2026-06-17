import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const links = [
    { to: '/', label: 'Dashboard', icon: '📊' },
    { to: '/beds', label: 'Bed Management', icon: '🛏️' },
    { to: '/patients', label: 'Patients', icon: '👥' },
    { to: '/medications', label: 'Medications', icon: '💊' },
    { to: '/rounds', label: 'Nurse Rounds', icon: '📋' },
    { to: '/discharge-planning', label: 'Discharge Planning', icon: '📤' },
  ];
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">🏥 InpatientCare</div>
        <nav className="sidebar-nav">
          {links.map(link => (
            <NavLink
              key={link.to}
              to={link.to}
              className={`sidebar-link ${location.pathname === link.to ? 'active' : ''}`}
            >
              <span>{link.icon}</span>
              {link.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}