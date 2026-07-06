import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE, get_current_user } from '../api-client';
import type { UserProfileResponse } from '../types';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<UserProfileResponse | null>(null);
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const data = await get_current_user();
        setUser(data);
      } catch {
        // ignore
      }
    };
    loadUser();
  }, []);

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo" onClick={() => navigate('/')}>
          <div className="header-logo-icon">
            <img src={`${BASE}/icons/vector-14.svg`} alt="Accenture" className="header-logo-accenture" />
            <img src={`${BASE}/icons/vector-251.svg`} alt="" className="header-logo-divider" />
          </div>
          <div className="header-logo-brand">
            <img src={`${BASE}/icons/group-2061.svg`} alt="Logo" className="header-logo-ring" />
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
              <img src={`${BASE}/icons/vector-2.svg`} alt="." />
              <img src={`${BASE}/icons/vector-1.svg`} alt="A" />
              <img src={`${BASE}/icons/vector.svg`} alt="I" />
            </div>
          </div>
        </div>
        <div className="header-actions">
          <button className="header-action-btn" type="button">
            <img src={`${BASE}/icons/svg-31.svg`} alt="Search" />
          </button>
          <button className="header-action-btn" type="button">
            <img src={`${BASE}/icons/svg-32.svg`} alt="Settings" />
          </button>
          <button className="header-action-btn" type="button">
            <img src={`${BASE}/icons/svg-33.svg`} alt="Notifications" />
            <span className="header-action-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <button className="new-chat-btn" type="button">
              <div className="new-chat-icon">
                <img src={`${BASE}/icons/svg-49.svg`} alt="New" style={{ width: 18, height: 18 }} />
              </div>
              <span className="new-chat-text">New Chat</span>
            </button>
          </div>
          <nav className="sidebar-nav">
            <button className={`nav-item ${isActive('/') ? 'active' : ''}`} onClick={() => navigate('/')}>
              <div className={`nav-item-icon ${isActive('/') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-34.svg`} alt="Dashboard" />
              </div>
              <span className="nav-item-text">Dashboard</span>
            </button>
            <button className={`nav-item ${isActive('/worklist') ? 'active' : ''}`} onClick={() => navigate('/worklist')}>
              <div className={`nav-item-icon ${isActive('/worklist') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-35.svg`} alt="Worklist" />
              </div>
              <span className="nav-item-text">Worklist</span>
            </button>
            <button className={`nav-item ${isActive('/marketplace') ? 'active' : ''}`} onClick={() => navigate('/marketplace')}>
              <div className={`nav-item-icon ${isActive('/marketplace') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-36.svg`} alt="Marketplace" />
              </div>
              <span className="nav-item-text">Marketplace</span>
            </button>
            <button className={`nav-item ${isActive('/projects') ? 'active' : ''}`} onClick={() => navigate('/projects')}>
              <div className={`nav-item-icon ${isActive('/projects') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-37.svg`} alt="Projects" />
              </div>
              <span className="nav-item-text">Projects</span>
            </button>
            <button className={`nav-item ${isActive('/favorites') ? 'active' : ''}`} onClick={() => navigate('/favorites')}>
              <div className={`nav-item-icon ${isActive('/favorites') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-38.svg`} alt="Favorites" />
              </div>
              <span className="nav-item-text">Favorites</span>
            </button>
          </nav>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-section-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" type="button" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span className="sidebar-section-title">Projects</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="Toggle" className="sidebar-section-chevron" style={{ transform: projectsExpanded ? 'rotate(180deg)' : 'none' }} />
            </button>
            {projectsExpanded && (
              <div className="sidebar-list">
                <button className="sidebar-list-item" type="button" onClick={() => navigate('/projects')}>
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/svg-40.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Create Project</span>
                  </div>
                </button>
                <button className="sidebar-list-item" type="button">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/svg-41.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Rein…</span>
                  </div>
                  <div className="sidebar-list-item-actions">
                    <img src={`${BASE}/icons/svg-42.svg`} alt="" className="sidebar-list-item-chevron" />
                  </div>
                </button>
                <button className="sidebar-list-item" type="button">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/svg-44.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinve…</span>
                  </div>
                </button>
                <button className="sidebar-list-item" type="button">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/svg-46.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinve…</span>
                  </div>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-section-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" type="button" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span className="sidebar-section-title">Recent Chats</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="Toggle" className="sidebar-section-chevron" style={{ transform: chatsExpanded ? 'rotate(180deg)' : 'none' }} />
            </button>
            {chatsExpanded && (
              <div className="sidebar-list">
                <button className="sidebar-list-item" type="button">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/svg-49.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Start new chat</span>
                  </div>
                </button>
                <button className="sidebar-list-item" type="button">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/svg-50.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinve…</span>
                  </div>
                </button>
                <button className="sidebar-list-item" type="button">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/svg-52.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinve…</span>
                  </div>
                </button>
                <button className="sidebar-list-item" type="button">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/svg-54.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinve…</span>
                  </div>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-section-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" type="button">
              <span className="sidebar-section-title">Archives</span>
              <img src={`${BASE}/icons/svg-56.svg`} alt="Toggle" className="sidebar-section-chevron" />
            </button>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar-wrapper">
              <div className="user-avatar">
                {user?.avatar_url ? (
                  <img src={user.avatar_url} alt={user.name} />
                ) : (
                  <div style={{ width: '100%', height: '100%', background: 'var(--color-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, color: 'var(--color-secondary)' }}>
                    {user?.name?.charAt(0) || 'M'}
                  </div>
                )}
              </div>
              <span className="user-status" />
            </div>
            <div className="user-info">
              <span className="user-name">{user?.name || 'Matthew Hogger'}</span>
              <span className="user-role">{user?.role || 'Solution Architect'}</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        {children}
        <footer className="app-footer">
          <span className="app-footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
      <button className="fab-button" type="button">
        <img src={`${BASE}/icons/svg-35.svg`} alt="AI Chat" style={{ filter: 'brightness(0) invert(1)' }} />
      </button>
    </div>
  );
}