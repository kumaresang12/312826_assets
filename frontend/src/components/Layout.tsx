import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
const navItems = [
  { path: '/', label: 'Dashboard', icon: '📊' },
  { path: '/students', label: 'Students', icon: '👥' },
  { path: '/courses', label: 'Courses', icon: '📚' },
  { path: '/attendance', label: 'Attendance', icon: '✅' },
  { path: '/reports', label: 'Reports', icon: '📈' },
  { path: '/audit-logs', label: 'Audit Logs', icon: '📋' },
];
function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const getPageTitle = () => {
    const item = navItems.find(n => n.path === location.pathname);
    if (item) return item.label;
    if (location.pathname.startsWith('/students/')) return 'Student Details';
    if (location.pathname.startsWith('/courses/')) return 'Course Details';
    return 'Student Records';
  };
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="logo-icon">🎓</div>
            <div>
              <div className="logo-text">EduTrack</div>
              <div className="logo-subtext">Student Management</div>
            </div>
          </div>
        </div>
        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Main Menu</div>
            {navItems.map(item => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                end={item.path === '/'}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">{getPageTitle()}</h1>
          <div className="topbar-actions">
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </span>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}
export default Layout;