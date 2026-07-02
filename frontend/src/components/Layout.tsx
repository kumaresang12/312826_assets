import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg> },
    { path: '/tasks', label: 'Tasks', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg> },
    { path: '/projects', label: 'Projects', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/></svg> },
  ];
  const isActive = (path: string) => location.pathname.startsWith(path);
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">TaskFlow</div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <div key={item.path} className={`nav-link ${isActive(item.path) ? 'active' : ''}`} onClick={() => navigate(item.path)}>
              {item.icon}
              <span>{item.label}</span>
            </div>
          ))}
        </nav>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}