import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/students', label: 'Students', icon: '👥' },
    { path: '/documents', label: 'Documents', icon: '📄' },
    { path: '/tasks', label: 'Tasks', icon: '✓' }
  ];
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">🎓 Student Portal</div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink key={item.path} to={item.path} className={({ isActive }) => `nav-link ${isActive || location.pathname.startsWith(item.path) ? 'active' : ''}`}>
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