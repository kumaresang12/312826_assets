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
    { path: '/favorites', label: 'Favorites', icon: 'bookmark.svg' },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="home-container">
      <div className="topbar">
        <div className="topbar-logo" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
          <img src={`${BASE}/icons/group-2061.svg`} alt="logo" className="logo-icon" />
          <span className="logo-text">
            <span>RE</span><span>INVENTION.AI</span>
          </span>
        </div>
        <div className="topbar-actions">
          <button className="topbar-btn">
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" />
          </button>
          <button className="topbar-btn">
            <img src={`${BASE}/icons/moon-01.svg`} alt="theme" />
          </button>
          <button className="topbar-btn">
            <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" />
            <span className="notification-dot" />
          </button>
        </div>
      </div>
      <aside className="sidebar">
        <div className="sidebar-new-chat">
          <button className="new-chat-btn" onClick={() => navigate('/chats')}>
            <div className="new-chat-icon" />
            <span className="new-chat-text">New Chat</span>
          </button>
        </div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <button
              key={item.path}
              className={`nav-item ${isActive(item.path) ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <div className="nav-item-icon">
                <img src={`${BASE}/icons/${item.icon}`} alt={item.label} />
              </div>
              <span className="nav-item-text" style={{ color: isActive(item.path) ? '#1D163D' : undefined }}>
                {item.label}
              </span>
            </button>
          ))}
        </nav>
        <div className="sidebar-sections" />
        <div className="sidebar-user">
          <div className="user-profile">
            <div className="user-avatar-container">
              <div className="user-avatar" />
              <div className="user-status" />
            </div>
            <div className="user-info">
              <span className="user-name">Matthew Hogger</span>
              <span className="user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content" style={{ paddingTop: 'var(--topbar-height)', paddingLeft: '24px' }}>
        {children}
      </main>
    </div>
  );
}