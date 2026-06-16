import { NavLink, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';

const navItems = [
  { path: '/', label: 'Dashboard', icon: '📊' },
  { path: '/students', label: 'Students', icon: '👨‍🎓' },
  { path: '/courses', label: 'Courses', icon: '📚' },
  { path: '/attendance', label: 'Attendance', icon: '✓' }
];

export default function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const getTitle = () => {
    const item = navItems.find(n => n.path === location.pathname || (n.path !== '/' && location.pathname.startsWith(n.path)));
    return item?.label || 'Dashboard';
  };
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="logo-icon">S</div>
            <span className="logo-text">StudentTrack</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink key={item.path} to={item.path} className={({ isActive }) => `nav-link ${isActive && item.path === location.pathname ? 'active' : ''}`} end={item.path === '/'}>
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="main-wrapper">
        <header className="topbar">
          <h1 className="topbar-title">{getTitle()}</h1>
        </header>
        <main className="main-content">{children}</main>
      </div>
    </div>
  );
}