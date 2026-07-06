import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE } from '../api-client';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const navItems = [
    { path: '/', label: 'Dashboard', icon: 'svg-34.svg' },
    { path: '/worklist', label: 'Worklist', icon: 'svg-35.svg' },
    { path: '/marketplace', label: 'Marketplace', icon: 'svg-36.svg' },
    { path: '/projects', label: 'Projects', icon: 'svg-37.svg' },
    { path: '/favorites', label: 'Favorites', icon: 'svg-38.svg' },
  ];
  const isActive = (path: string) => {
    if (path === '/worklist') {
      return location.pathname.startsWith('/worklist');
    }
    return location.pathname === path;
  };
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
          <img src={`${BASE}/icons/vector-14.svg`} alt="arrow" className="header-logo-arrow" />
          <img src={`${BASE}/icons/group-2061.svg`} alt="logo" className="header-logo-icon" />
          <img src={`${BASE}/icons/vector-251.svg`} alt="divider" className="header-logo-divider" />
          <div className="header-logo-text">
            <img src={`${BASE}/icons/vector-13.svg`} alt="R" />
            <img src={`${BASE}/icons/vector-12.svg`} alt="E" />
            <img src={`${BASE}/icons/vector.svg`} alt="I" />
            <img src={`${BASE}/icons/vector-10.svg`} alt="N" />
            <img src={`${BASE}/icons/vector-9.svg`} alt="V" />
            <img src={`${BASE}/icons/vector-8.svg`} alt="E" />
            <img src={`${BASE}/icons/vector-7.svg`} alt="N" />
            <img src={`${BASE}/icons/vector-6.svg`} alt="T" />
            <img src={`${BASE}/icons/vector.svg`} alt="I" />
            <img src={`${BASE}/icons/vector-4.svg`} alt="O" />
            <img src={`${BASE}/icons/vector-3.svg`} alt="N" />
            <img src={`${BASE}/icons/vector-2.svg`} alt="dot" />
            <img src={`${BASE}/icons/vector-1.svg`} alt="A" />
            <img src={`${BASE}/icons/vector.svg`} alt="I" />
          </div>
        </div>
        <div className="header-actions">
          <button className="header-action-btn" title="Search">
            <img src={`${BASE}/icons/svg-31.svg`} alt="search" />
          </button>
          <button className="header-action-btn" title="Settings">
            <img src={`${BASE}/icons/svg-32.svg`} alt="settings" />
          </button>
          <button className="header-action-btn header-notification-btn" title="Notifications">
            <img src={`${BASE}/icons/svg-33.svg`} alt="notifications" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="sidebar-new-chat">
            <button className="sidebar-new-chat-btn">
              <div className="sidebar-new-chat-icon">
                <img src={`${BASE}/icons/svg-49.svg`} alt="new chat" />
              </div>
              <span className="sidebar-new-chat-text">New Chat</span>
            </button>
          </div>
          <nav className="sidebar-nav">
            {navItems.map((item) => (
              <button
                key={item.path}
                className={`sidebar-nav-item ${isActive(item.path) ? 'active' : ''}`}
                onClick={() => navigate(item.path)}
              >
                <div className="sidebar-nav-icon">
                  <img src={`${BASE}/icons/${item.icon}`} alt={item.label} />
                </div>
                <span className="sidebar-nav-text">{item.label}</span>
              </button>
            ))}
          </nav>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-section-divider"><hr /></div>
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span className="sidebar-section-title">Projects</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="expand" className="sidebar-section-chevron" style={{ transform: projectsExpanded ? 'rotate(180deg)' : 'rotate(0)' }} />
            </button>
            {projectsExpanded && (
              <div className="sidebar-section-list">
                <button className="sidebar-list-item">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/svg-40.svg`} alt="create" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Create Project</span>
                  </div>
                </button>
                <button className="sidebar-list-item">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/svg-41.svg`} alt="project" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Rein…</span>
                  </div>
                  <div className="sidebar-list-item-actions">
                    <img src={`${BASE}/icons/svg-42.svg`} alt="chevron" className="sidebar-list-item-chevron" />
                  </div>
                </button>
                <button className="sidebar-list-item">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/svg-44.svg`} alt="project" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinve…</span>
                  </div>
                </button>
                <button className="sidebar-list-item">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/svg-46.svg`} alt="project" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinve…</span>
                  </div>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-section-divider"><hr /></div>
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span className="sidebar-section-title">Recent Chats</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="expand" className="sidebar-section-chevron" style={{ transform: chatsExpanded ? 'rotate(180deg)' : 'rotate(0)' }} />
            </button>
            {chatsExpanded && (
              <div className="sidebar-section-list">
                <button className="sidebar-list-item">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/svg-49.svg`} alt="new" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Start new chat</span>
                  </div>
                </button>
                <button className="sidebar-list-item">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/svg-50.svg`} alt="chat" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinve…</span>
                  </div>
                </button>
                <button className="sidebar-list-item">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/svg-52.svg`} alt="chat" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinve…</span>
                  </div>
                </button>
                <button className="sidebar-list-item">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/svg-54.svg`} alt="chat" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinve…</span>
                  </div>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-section-divider"><hr /></div>
          <div className="sidebar-section">
            <button className="sidebar-archives-btn">
              <span className="sidebar-section-title">Archives</span>
              <img src={`${BASE}/icons/svg-56.svg`} alt="expand" className="sidebar-section-chevron" />
            </button>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-content">
            <div className="sidebar-user-avatar">
              <div className="sidebar-user-avatar-img" style={{ background: 'var(--color-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: 500, color: 'var(--color-secondary)' }}>MH</div>
              <span className="sidebar-user-avatar-status" />
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">Matthew Hogger</span>
              <span className="sidebar-user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <div className="main-wrapper">
        <div className="main-content">
          {children}
        </div>
        <footer className="page-footer">
          <span className="page-footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </div>
      <button className="fab-btn" title="AI Chat">
        <img src={`${BASE}/icons/svg-35.svg`} alt="AI Chat" style={{ filter: 'brightness(0) invert(1)' }} />
      </button>
    </div>
  );
}