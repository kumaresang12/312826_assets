import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

const navItems = [
  { path: '/', label: 'Dashboard', icon: '📊' },
  { path: '/attendance', label: 'Mark Attendance', icon: '✅' },
  { path: '/attendance/history', label: 'Attendance History', icon: '📅' },
  { path: '/students', label: 'Students', icon: '👨‍🎓' },
  { path: '/classes', label: 'Classes', icon: '🏫' },
  { path: '/teachers', label: 'Teachers', icon: '👩‍🏫' },
];

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname;
  const getPageTitle = () => {
    if (currentPath === '/') return 'Dashboard';
    if (currentPath === '/attendance') return 'Mark Attendance';
    if (currentPath === '/attendance/history') return 'Attendance History';
    if (currentPath === '/students') return 'Students';
    if (currentPath === '/classes') return 'Classes';
    if (currentPath.startsWith('/classes/')) return 'Class Details';
    if (currentPath === '/teachers') return 'Teachers';
    return 'Attendance System';
  };
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">Attendance</div>
        </div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <div
              key={item.path}
              className={`nav-link ${currentPath === item.path ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </div>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <h1 className="topbar-title">{getPageTitle()}</h1>
        </header>
        <div className="content-area">{children}</div>
      </main>
    </div>
  );
}