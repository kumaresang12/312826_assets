import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BASE, get_current_user } from '../api-client';
import type { UserResponse } from '../types';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(false);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const data = await get_current_user();
        setUser(data);
      } catch {
        // silently fail
      }
    };
    loadUser();
  }, []);

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: 'svg-34.svg', disabled: true },
    { path: '/worklist', label: 'Worklist', icon: 'svg-35.svg', disabled: false },
    { path: '/marketplace', label: 'Marketplace', icon: 'svg-36.svg', disabled: true },
    { path: '/projects', label: 'Projects', icon: 'svg-37.svg', disabled: true },
    { path: '/favorites', label: 'Favorites', icon: 'svg-38.svg', disabled: true },
  ];

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <div className="header-logo-icon">
            <img src={`${BASE}/icons/vector-14.svg`} alt="logo" style={{ width: 25, height: 26 }} />
            <img src={`${BASE}/icons/group-2061.svg`} alt="ring" style={{ width: 24, height: 24 }} />
          </div>
          <div className="header-divider" />
          <div className="header-logo-text">
            <img src={`${BASE}/icons/vector-13.svg`} alt="R" style={{ width: 12, height: 16 }} />
            <img src={`${BASE}/icons/vector-12.svg`} alt="E" style={{ width: 10, height: 16 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ width: 1, height: 16 }} />
            <img src={`${BASE}/icons/vector-10.svg`} alt="N" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-9.svg`} alt="V" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-8.svg`} alt="E" style={{ width: 10, height: 16 }} />
            <img src={`${BASE}/icons/vector-7.svg`} alt="N" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-6.svg`} alt="T" style={{ width: 12, height: 16 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ width: 1, height: 16 }} />
            <img src={`${BASE}/icons/vector-4.svg`} alt="O" style={{ width: 14, height: 17 }} />
            <img src={`${BASE}/icons/vector-3.svg`} alt="N" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-2.svg`} alt="dot" style={{ width: 2, height: 2 }} />
            <img src={`${BASE}/icons/vector-1.svg`} alt="A" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ width: 1, height: 16 }} />
          </div>
        </div>
        <div className="header-actions">
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-31.svg`} alt="search" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-32.svg`} alt="settings" />
          </button>
          <button className="header-action-btn notification-btn">
            <img src={`${BASE}/icons/svg-33.svg`} alt="notifications" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="sidebar-new-chat">
            <div className="sidebar-new-chat-icon">
              <img src={`${BASE}/icons/svg-49.svg`} alt="new chat" style={{ width: 18, height: 18 }} />
            </div>
            <span className="sidebar-new-chat-text">New Chat</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <div
              key={item.path}
              className={`sidebar-nav-item ${location.pathname === item.path ? 'active' : ''}`}
              onClick={() => !item.disabled && navigate(item.path)}
              style={{ cursor: item.disabled ? 'default' : 'pointer', opacity: item.disabled ? 0.6 : 1 }}
            >
              <div className={`sidebar-nav-icon ${location.pathname === item.path ? 'active' : ''}`}>
                <img src={`${BASE}/icons/${item.icon}`} alt={item.label} />
              </div>
              <span className="sidebar-nav-text">{item.label}</span>
            </div>
          ))}
        </nav>
        <div className="sidebar-content">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span className="sidebar-section-title">Projects</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="chevron" className={`sidebar-section-chevron ${!projectsExpanded ? 'collapsed' : ''}`} />
            </button>
            {projectsExpanded && (
              <div className="sidebar-section-list">
                <div className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-40.svg`} alt="create" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Create Project</span>
                  </div>
                </div>
                <div className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-41.svg`} alt="project" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Rein…</span>
                  </div>
                  <div className="sidebar-section-item-actions">
                    <img src={`${BASE}/icons/svg-42.svg`} alt="expand" className="sidebar-section-item-chevron" />
                  </div>
                </div>
                <div className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-44.svg`} alt="project" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </div>
                <div className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-46.svg`} alt="project" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span className="sidebar-section-title">Recent Chats</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="chevron" className={`sidebar-section-chevron ${!chatsExpanded ? 'collapsed' : ''}`} />
            </button>
            {chatsExpanded && (
              <div className="sidebar-section-list">
                <div className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-49.svg`} alt="new" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Start new chat</span>
                  </div>
                </div>
                <div className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-50.svg`} alt="chat" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </div>
                <div className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-52.svg`} alt="chat" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </div>
                <div className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-54.svg`} alt="chat" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setArchivesExpanded(!archivesExpanded)}>
              <span className="sidebar-section-title">Archives</span>
              <img src={`${BASE}/icons/svg-56.svg`} alt="chevron" className={`sidebar-section-chevron ${!archivesExpanded ? 'collapsed' : ''}`} />
            </button>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-content">
            <div className="sidebar-user-avatar">
              <div className="sidebar-user-avatar-img" style={{ background: '#F3F5F7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, color: '#1B203C' }}>
                {user ? user.name.charAt(0) : 'M'}
              </div>
              <span className="sidebar-user-status" />
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">{user?.name || 'Matthew Hogger'}</span>
              <span className="sidebar-user-role">{user?.role || 'Solution Architect'}</span>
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