import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const getPageTitle = () => {
    if (location.pathname === '/') return 'Dashboard';
    if (location.pathname.startsWith('/tasks/')) return 'Task Details';
    if (location.pathname === '/tasks') return 'Tasks';
    if (location.pathname.startsWith('/projects/')) return 'Project Details';
    if (location.pathname === '/projects') return 'Projects';
    if (location.pathname === '/tags') return 'Tags';
    if (location.pathname === '/settings/views') return 'Saved Views';
    return 'Task Manager';
  };
  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">✓</div>
            <span>TaskFlow</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Main</div>
            <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} end>
              <span className="nav-icon">📊</span>
              Dashboard
            </NavLink>
            <NavLink to="/tasks" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">📋</span>
              Tasks
            </NavLink>
            <NavLink to="/projects" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">📁</span>
              Projects
            </NavLink>
          </div>
          <div className="nav-section">
            <div className="nav-section-title">Management</div>
            <NavLink to="/tags" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">🏷️</span>
              Tags
            </NavLink>
            <NavLink to="/settings/views" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">👁️</span>
              Saved Views
            </NavLink>
          </div>
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">{getPageTitle()}</h1>
          <div className="topbar-actions">
            <div className="avatar">JD</div>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}