import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin');
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">🌍 Time Converter</div>
        <nav className="sidebar-nav">
          <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            🕐 Converter
          </NavLink>
          <NavLink to="/admin" end className={({ isActive }) => `nav-item ${isActive && location.pathname === '/admin' ? 'active' : ''}`}>
            🔐 Admin
          </NavLink>
          {isAdmin && (
            <>
              <div className="nav-section">Admin Menu</div>
              <NavLink to="/admin/audit" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                📋 Audit Log
              </NavLink>
              <NavLink to="/admin/timezones" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                🌐 Timezones
              </NavLink>
              <NavLink to="/admin/bulk-import" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                📥 Bulk Import
              </NavLink>
            </>
          )}
        </nav>
      </aside>
      <main className="main-content">{children}</main>
      <nav className="bottom-nav">
        <NavLink to="/" className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
          <span>🕐</span>
          <span>Converter</span>
        </NavLink>
        <NavLink to="/admin" className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
          <span>🔐</span>
          <span>Admin</span>
        </NavLink>
      </nav>
    </div>
  );
}