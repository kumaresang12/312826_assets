import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE, get_user_profile } from '../api-client';
import type { UserProfile } from '../types';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const profile = await get_user_profile();
        setUser(profile);
      } catch (e) {
        console.error('Failed to load user profile:', e);
      }
    };
    loadUser();
  }, []);

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <div className="header-logo-icon">
            <img src={`${BASE}/icons/vector-14.svg`} alt="logo" style={{ width: 25, height: 26 }} />
            <img src={`${BASE}/icons/vector-251.svg`} alt="divider" style={{ width: 1, height: 28, opacity: 0.7, marginLeft: 8, marginRight: 8 }} />
            <img src={`${BASE}/icons/group-2061.svg`} alt="reinvention" style={{ width: 24, height: 24 }} />
            <div style={{ display: 'flex', alignItems: 'center', marginLeft: 8 }}>
              <img src={`${BASE}/icons/vector-13.svg`} alt="" style={{ width: 12, height: 16, marginRight: 2 }} />
              <img src={`${BASE}/icons/vector-12.svg`} alt="" style={{ width: 10, height: 16, marginRight: 2 }} />
              <img src={`${BASE}/icons/vector.svg`} alt="" style={{ width: 1, height: 16, marginRight: 5 }} />
              <img src={`${BASE}/icons/vector-10.svg`} alt="" style={{ width: 13, height: 16, marginRight: 2 }} />
              <img src={`${BASE}/icons/vector-9.svg`} alt="" style={{ width: 13, height: 16, marginRight: 2 }} />
              <img src={`${BASE}/icons/vector-8.svg`} alt="" style={{ width: 10, height: 16, marginRight: 2 }} />
              <img src={`${BASE}/icons/vector-7.svg`} alt="" style={{ width: 13, height: 16, marginRight: 2 }} />
              <img src={`${BASE}/icons/vector-6.svg`} alt="" style={{ width: 12, height: 16, marginRight: 2 }} />
              <img src={`${BASE}/icons/vector.svg`} alt="" style={{ width: 1, height: 16, marginRight: 5 }} />
              <img src={`${BASE}/icons/vector-4.svg`} alt="" style={{ width: 14, height: 17, marginRight: 2 }} />
              <img src={`${BASE}/icons/vector-3.svg`} alt="" style={{ width: 13, height: 16, marginRight: 2 }} />
              <img src={`${BASE}/icons/vector-2.svg`} alt="" style={{ width: 2, height: 2, marginRight: 2 }} />
              <img src={`${BASE}/icons/vector-1.svg`} alt="" style={{ width: 13, height: 16, marginRight: 2 }} />
              <img src={`${BASE}/icons/vector.svg`} alt="" style={{ width: 1, height: 16 }} />
            </div>
          </div>
        </div>
        <div className="header-actions">
          <button className="header-action-btn" type="button">
            <img src={`${BASE}/icons/svg-31.svg`} alt="search" />
          </button>
          <button className="header-action-btn" type="button">
            <img src={`${BASE}/icons/svg-32.svg`} alt="settings" />
          </button>
          <button className="header-action-btn" type="button">
            <img src={`${BASE}/icons/svg-33.svg`} alt="notifications" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-new-chat">
          <button className="sidebar-new-chat-btn" type="button">
            <div className="avatar-container">
              <img src={`${BASE}/icons/svg-49.svg`} alt="new chat" style={{ width: 18, height: 18 }} />
            </div>
            <span>New Chat</span>
          </button>
        </div>
        <nav className="sidebar-nav">
          <button className={`sidebar-nav-item${isActive('/') ? ' active' : ''}`} onClick={() => navigate('/')} type="button">
            <div className="icon-container">
              <img src={`${BASE}/icons/svg-34.svg`} alt="dashboard" />
            </div>
            <span>Dashboard</span>
          </button>
          <button className={`sidebar-nav-item${isActive('/worklist') || isActive('/worklist/flat') ? ' active' : ''}`} onClick={() => navigate('/worklist')} type="button">
            <div className="icon-container">
              <img src={`${BASE}/icons/svg-35.svg`} alt="worklist" />
            </div>
            <span>Worklist</span>
          </button>
          <button className={`sidebar-nav-item${isActive('/marketplace') ? ' active' : ''}`} onClick={() => navigate('/marketplace')} type="button">
            <div className="icon-container">
              <img src={`${BASE}/icons/svg-36.svg`} alt="marketplace" />
            </div>
            <span>Marketplace</span>
          </button>
          <button className={`sidebar-nav-item${isActive('/projects') ? ' active' : ''}`} onClick={() => navigate('/projects')} type="button">
            <div className="icon-container">
              <img src={`${BASE}/icons/svg-37.svg`} alt="projects" />
            </div>
            <span>Projects</span>
          </button>
          <button className={`sidebar-nav-item${isActive('/favorites') ? ' active' : ''}`} onClick={() => navigate('/favorites')} type="button">
            <div className="icon-container">
              <img src={`${BASE}/icons/svg-38.svg`} alt="favorites" />
            </div>
            <span>Favorites</span>
          </button>
        </nav>
        <div className="sidebar-middle">
          <div className="sidebar-scrollable">
            <div className="sidebar-divider"><hr /></div>
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)} type="button">
                <span>Projects</span>
                <img src={`${BASE}/icons/svg-39.svg`} alt="expand" className={`filter-section-chevron${projectsExpanded ? ' expanded' : ''}`} />
              </button>
              {projectsExpanded && (
                <div className="sidebar-section-list">
                  <button className="sidebar-section-item" type="button">
                    <img src={`${BASE}/icons/svg-40.svg`} alt="create" />
                    <span>Create Project</span>
                  </button>
                  <button className="sidebar-section-item" type="button">
                    <img src={`${BASE}/icons/svg-41.svg`} alt="project" />
                    <span>Technology Rein…</span>
                  </button>
                  <button className="sidebar-section-item" type="button">
                    <img src={`${BASE}/icons/svg-44.svg`} alt="project" />
                    <span>Technology Reinve…</span>
                  </button>
                  <button className="sidebar-section-item" type="button">
                    <img src={`${BASE}/icons/svg-46.svg`} alt="project" />
                    <span>Technology Reinve…</span>
                  </button>
                </div>
              )}
            </div>
            <div className="sidebar-divider"><hr /></div>
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setChatsExpanded(!chatsExpanded)} type="button">
                <span>Recent Chats</span>
                <img src={`${BASE}/icons/svg-39.svg`} alt="expand" className={`filter-section-chevron${chatsExpanded ? ' expanded' : ''}`} />
              </button>
              {chatsExpanded && (
                <div className="sidebar-section-list">
                  <button className="sidebar-section-item" type="button">
                    <img src={`${BASE}/icons/svg-49.svg`} alt="new chat" />
                    <span>Start new chat</span>
                  </button>
                  <button className="sidebar-section-item" type="button">
                    <img src={`${BASE}/icons/svg-50.svg`} alt="chat" />
                    <span>Technology Reinve…</span>
                  </button>
                  <button className="sidebar-section-item" type="button">
                    <img src={`${BASE}/icons/svg-52.svg`} alt="chat" />
                    <span>Technology Reinve…</span>
                  </button>
                  <button className="sidebar-section-item" type="button">
                    <img src={`${BASE}/icons/svg-54.svg`} alt="chat" />
                    <span>Technology Reinve…</span>
                  </button>
                </div>
              )}
            </div>
            <div className="sidebar-divider"><hr /></div>
            <div className="sidebar-section">
              <button className="sidebar-section-header" type="button">
                <span>Archives</span>
                <img src={`${BASE}/icons/svg-56.svg`} alt="expand" style={{ transform: 'rotate(-90deg)' }} />
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-content">
            <div className="sidebar-user-avatar">
              <img src={user?.avatar_url || `${BASE}/icons/svg-34.svg`} alt="avatar" />
              <span className="sidebar-user-status" />
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">{user?.user_name || 'Matthew Hogger'}</span>
              <span className="sidebar-user-role">{user?.role || 'Solution Architect'}</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        {children}
      </main>
      <button className="fab-button" type="button">
        <img src={`${BASE}/icons/svg-35.svg`} alt="AI Chat" />
      </button>
    </div>
  );
}