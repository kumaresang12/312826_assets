import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { path: '/', label: 'Dashboard', icon: '📊' },
    { path: '/uploads', label: 'Uploads', icon: '📁' },
    { path: '/students', label: 'Students', icon: '👤' },
    { path: '/programs', label: 'Programs', icon: '📚' },
    { path: '/enrollment-terms', label: 'Enrollment Terms', icon: '📅' }
  ];
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-title">Student Onboarding</div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={`sidebar-link ${location.pathname === item.path ? 'active' : ''}`}
            >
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