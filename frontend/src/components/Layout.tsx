import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: '📊' },
  { path: '/students', label: 'Students', icon: '👨‍🎓' },
  { path: '/courses', label: 'Courses', icon: '📚' },
  { path: '/attendance', label: 'Attendance', icon: '✅' },
  { path: '/departments', label: 'Departments', icon: '🏢' },
];
const Layout: React.FC<LayoutProps> = ({ children }) => {
  const location = useLocation();
  const getPageTitle = () => {
    const item = navItems.find(n => location.pathname.startsWith(n.path));
    if (location.pathname.includes('/students/') && location.pathname !== '/students') return 'Student Details';
    if (location.pathname.includes('/courses/') && location.pathname !== '/courses') return 'Course Details';
    return item?.label || 'Dashboard';
  };
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="logo-icon">SR</div>
            <div>
              <div className="logo-text">StudentRec</div>
              <div className="logo-subtitle">Management System</div>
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
              >
                <span className="nav-icon">{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">{getPageTitle()}</h1>
          <div className="topbar-actions">
            <span style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </span>
          </div>
        </header>
        <div className="page-content">
          {children}
        </div>
      </main>
    </div>
  );
};
export default Layout;