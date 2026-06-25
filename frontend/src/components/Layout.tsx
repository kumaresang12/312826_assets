import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/roster', label: 'Class Roster', icon: '📋' },
    { path: '/students', label: 'Students', icon: '👨‍🎓' },
    { path: '/classes', label: 'Classes', icon: '🏫' },
    { path: '/records', label: 'Attendance Records', icon: '📝' },
  ];
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-title">Attendance</div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={`nav-link ${location.pathname === item.path || location.pathname.startsWith(item.path + '/') ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}
export default Layout;