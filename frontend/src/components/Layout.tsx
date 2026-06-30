import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE } from '../api-client';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: 'svg.svg' },
    { path: '/worklist', label: 'Worklist', icon: 'svg-1.svg' },
    { path: '/marketplace', label: 'Marketplace', icon: 'svg-2.svg' },
    { path: '/projects', label: 'Projects', icon: 'svg-3.svg' },
    { path: '/favorites', label: 'Favorites', icon: 'bookmark.svg' }
  ];
  const isActive = (path: string) => location.pathname === path || (path === '/dashboard' && location.pathname === '/');
  return (
    <div className="app-container">
      <aside className="sidebar">
        <div>
          <div className="sidebar-header">
            <div className="sidebar-new-chat" onClick={() => navigate('/')}>
              <div className="sidebar-new-chat-icon">
                <img src={`${BASE}/icons/plus.svg`} alt="New" style={{ width: 16, height: 16 }} />
              </div>
              <span className="sidebar-new-chat-text">New Chat</span>
            </div>
          </div>
          <nav className="sidebar-nav" style={{ marginTop: 20 }}>
            {navItems.map(item => (
              <div
                key={item.path}
                className={`sidebar-nav-item ${isActive(item.path) ? 'active' : ''}`}
                onClick={() => navigate(item.path)}
              >
                <div className="sidebar-nav-icon">
                  <img src={`${BASE}/icons/${item.icon}`} alt={item.label} />
                </div>
                <span className="sidebar-nav-text">{item.label}</span>
              </div>
            ))}
          </nav>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-container">
            <div className="sidebar-avatar">
              <img src={`${BASE}/icons/ellipse-1154.svg`} alt="Avatar" />
              <div className="sidebar-avatar-status" />
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">Matthew Hogger</span>
              <span className="sidebar-user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}