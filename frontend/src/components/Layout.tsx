import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { path: '/', label: 'Dashboard', icon: '📊' },
    { path: '/learners', label: 'Learners', icon: '👥' },
    { path: '/courses', label: 'Courses', icon: '📚' },
    { path: '/assignments', label: 'Assignments', icon: '📋' },
    { path: '/exemptions', label: 'Exemptions', icon: '🔓' },
    { path: '/notifications', label: 'Notifications', icon: '🔔' },
  ];
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">📖 Compliance Training</div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink key={item.path} to={item.path} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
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