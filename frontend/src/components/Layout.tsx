import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: '📊' },
  { path: '/students', label: 'Students', icon: '👥' },
  { path: '/attendance', label: 'Attendance', icon: '✓' },
  { path: '/classes', label: 'Classes', icon: '🏫' },
  { path: '/notifications', label: 'Notifications', icon: '🔔' },
  { path: '/reports', label: 'Reports', icon: '📄' },
  { path: '/users', label: 'Users', icon: '👤' },
  { path: '/audit-logs', label: 'Audit Logs', icon: '📋' },
  { path: '/settings', label: 'Settings', icon: '⚙️' },
];

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const getPageTitle = () => {
    const item = navItems.find(n => location.pathname.startsWith(n.path));
    return item?.label || 'Student Records';
  };
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">SR</div>
          <span className="sidebar-title">Student Records</span>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">{getPageTitle()}</h1>
          <div className="topbar-actions">
            <button className="btn btn-ghost btn-icon" title="Refresh">🔄</button>
            <button className="btn btn-ghost btn-icon" title="Help">❓</button>
          </div>
        </header>
        <div className="page-container">{children}</div>
      </main>
    </div>
  );
}