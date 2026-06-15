import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

const navItems = [
  { path: '/', label: 'Dashboard', icon: '📊' },
  { path: '/students', label: 'Students', icon: '👨‍🎓' },
  { path: '/attendance', label: 'Attendance', icon: '✓' },
  { path: '/classes', label: 'Classes', icon: '🏫' },
  { path: '/notifications', label: 'Notifications', icon: '🔔' },
  { path: '/reports', label: 'Reports', icon: '📄' },
  { path: '/users', label: 'Users', icon: '👥' },
  { path: '/audit-logs', label: 'Audit Logs', icon: '📋' },
  { path: '/settings', label: 'Settings', icon: '⚙️' },
];

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const currentPath = location.pathname;
  const pageTitle = navItems.find(item => 
    item.path === '/' ? currentPath === '/' : currentPath.startsWith(item.path)
  )?.label || 'Student Records';

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">📚</div>
            <span className="sidebar-logo-text">EduTrack</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => 
                `nav-link ${isActive || (item.path !== '/' && currentPath.startsWith(item.path)) ? 'active' : ''}`
              }
              end={item.path === '/'}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">{pageTitle}</h1>
          <div className="topbar-actions">
            <button className="btn btn-ghost" title="Refresh">🔄</button>
            <button className="btn btn-ghost" title="Help">❓</button>
          </div>
        </header>
        <div className="page-content">
          {children}
        </div>
      </main>
    </div>
  );
}