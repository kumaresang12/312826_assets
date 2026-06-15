import { NavLink, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
interface LayoutProps {
  children: ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const getPageTitle = () => {
    const path = location.pathname;
    if (path.includes('/dashboard')) return 'Dashboard';
    if (path.includes('/worklist/team')) return 'Team Worklist';
    if (path.includes('/worklist/project')) return 'Project Worklist';
    if (path.includes('/worklist')) return 'My Worklist';
    if (path.includes('/tasks/')) return 'Task Details';
    if (path.includes('/tasks')) return 'All Tasks';
    if (path.includes('/projects/')) return 'Project Details';
    if (path.includes('/projects')) return 'Projects';
    if (path.includes('/teams/') && path.includes('/members')) return 'Team Members';
    if (path.includes('/teams/')) return 'Team Details';
    if (path.includes('/teams')) return 'Teams';
    if (path.includes('/users')) return 'Users';
    if (path.includes('/marketplace')) return 'Marketplace';
    if (path.includes('/settings')) return 'Settings';
    if (path.includes('/notifications')) return 'Notifications';
    if (path.includes('/admin')) return 'Admin';
    return 'Task Worklist';
  };
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="logo-icon">TW</div>
            <span className="logo-text">TaskWorklist</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Overview</div>
            <NavLink to="/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">📊</span>
              Dashboard
            </NavLink>
            <NavLink to="/worklist" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">📋</span>
              My Worklist
            </NavLink>
          </div>
          <div className="nav-section">
            <div className="nav-section-title">Work</div>
            <NavLink to="/tasks" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">✓</span>
              All Tasks
            </NavLink>
            <NavLink to="/projects" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">📁</span>
              Projects
            </NavLink>
            <NavLink to="/teams" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">👥</span>
              Teams
            </NavLink>
          </div>
          <div className="nav-section">
            <div className="nav-section-title">Admin</div>
            <NavLink to="/users" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">👤</span>
              Users
            </NavLink>
            <NavLink to="/marketplace" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">🛒</span>
              Marketplace
            </NavLink>
            <NavLink to="/settings" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">⚙️</span>
              Settings
            </NavLink>
          </div>
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">{getPageTitle()}</h1>
          <div className="topbar-actions">
            <NavLink to="/notifications" className="notification-btn">
              <span>🔔</span>
              <span className="notification-badge"></span>
            </NavLink>
            <div className="user-avatar">JD</div>
          </div>
        </header>
        <div className="page-content">
          {children}
        </div>
      </main>
    </div>
  );
}