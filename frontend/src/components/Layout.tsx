import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const links = [
    { to: '/', label: 'Dashboard', icon: '📊' },
    { to: '/students', label: 'Students', icon: '🎓' },
    { to: '/documents', label: 'Documents', icon: '📄' },
    { to: '/tasks', label: 'Tasks', icon: '✅' }
  ];
  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">🎓 Onboarding</div>
        <nav className="sidebar-nav">
          {links.map(link => (
            <NavLink key={link.to} to={link.to} className={`sidebar-link ${isActive(link.to) ? 'active' : ''}`}>
              <span>{link.icon}</span>
              <span>{link.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}