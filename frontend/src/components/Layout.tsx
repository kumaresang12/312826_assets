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
    { path: '/favorites', label: 'Favorites', icon: 'svg-3.svg' },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="home-page">
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <button className="new-chat-btn" onClick={() => navigate('/')}>
              <div className="new-chat-icon">
                <div className="new-chat-icon-inner" />
              </div>
              <span className="new-chat-text">New Chat</span>
            </button>
          </div>
          <nav className="sidebar-nav">
            {navItems.map((item) => (
              <button
                key={item.path}
                className="nav-item"
                onClick={() => navigate(item.path)}
                style={{ background: isActive(item.path) ? 'rgba(0,0,0,0.04)' : undefined }}
              >
                <div className="nav-icon-container">
                  <img src={`${BASE}/icons/${item.icon}`} alt={item.label} className="nav-icon" />
                </div>
                <span className="nav-text" style={{ color: isActive(item.path) ? '#1D163D' : undefined }}>
                  {item.label}
                </span>
              </button>
            ))}
          </nav>
        </div>
        <div className="sidebar-user">
          <div className="user-profile">
            <div className="user-avatar-container">
              <div className="user-avatar">
                <div style={{ width: 42, height: 42, background: '#E1E6EA', borderRadius: '50%' }} />
              </div>
              <div className="user-status" />
            </div>
            <div className="user-info">
              <span className="user-name">User</span>
              <span className="user-role">Member</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-wrapper">
        <header className="topbar">
          <div className="logo">
            <img src={`${BASE}/icons/group-2061.svg`} alt="Logo" className="logo-icon" />
            <span className="logo-text"><span>RE</span>INVENTION.AI</span>
          </div>
          <div className="topbar-actions">
            <button className="topbar-btn">
              <svg className="topbar-icon" viewBox="0 0 20 20" fill="none" stroke="#808283" strokeWidth="1.5">
                <circle cx="9" cy="9" r="6" />
                <path d="M14 14L18 18" />
              </svg>
            </button>
            <button className="topbar-btn">
              <svg className="topbar-icon" viewBox="0 0 20 20" fill="none" stroke="#808283" strokeWidth="1.5">
                <path d="M10 2a6 6 0 00-6 6c0 2.5-1 5-1 5h14s-1-2.5-1-5a6 6 0 00-6-6z" />
                <path d="M8.5 17a2 2 0 003 0" />
              </svg>
              <span className="notification-badge" />
            </button>
          </div>
        </header>
        <div style={{ flex: 1, padding: '80px 24px 24px', overflowY: 'auto' }}>
          {children}
        </div>
      </main>
    </div>
  );
}