import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const isActive = (path: string) => {
    if (path === '/dashboard') return location.pathname === '/dashboard';
    return location.pathname.startsWith(path);
  };
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-title">📚 Attendance</div>
        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={`sidebar-link ${isActive('/dashboard') ? 'active' : ''}`}>
            📊 Dashboard
          </NavLink>
          <NavLink to="/classes" className={`sidebar-link ${isActive('/classes') ? 'active' : ''}`}>
            🏫 Classes
          </NavLink>
          <NavLink to="/students" className={`sidebar-link ${isActive('/students') ? 'active' : ''}`}>
            👥 Students
          </NavLink>
          <NavLink to="/attendance" className={`sidebar-link ${isActive('/attendance') ? 'active' : ''}`}>
            📋 Attendance
          </NavLink>
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}