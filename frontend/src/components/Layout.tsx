import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(false);

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/vector-14.svg`} alt="Logo" className="header-logo-icon" />
          <div className="header-logo-divider" />
          <img src={`${BASE}/icons/group-2061.svg`} alt="AI" className="header-logo-group" />
          <div className="header-logo-text">
            <img src={`${BASE}/icons/vector-13.svg`} alt="R" style={{ width: 12, height: 16 }} />
            <img src={`${BASE}/icons/vector-12.svg`} alt="E" style={{ width: 10, height: 16 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ width: 1, height: 16 }} />
            <img src={`${BASE}/icons/vector-7.svg`} alt="N" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-9.svg`} alt="V" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-8.svg`} alt="E" style={{ width: 10, height: 16 }} />
            <img src={`${BASE}/icons/vector-7.svg`} alt="N" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-6.svg`} alt="T" style={{ width: 12, height: 16 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ width: 1, height: 16 }} />
            <img src={`${BASE}/icons/vector-4.svg`} alt="O" style={{ width: 14, height: 17 }} />
            <img src={`${BASE}/icons/vector-3.svg`} alt="N" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-2.svg`} alt="." style={{ width: 2, height: 2 }} />
            <img src={`${BASE}/icons/vector-1.svg`} alt="A" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ width: 1, height: 16 }} />
          </div>
        </div>
        <div className="header-actions">
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" />
          </button>
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" />
          </button>
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" />
            <span className="header-notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="sidebar-new-chat">
            <button className="sidebar-new-chat-btn" onClick={() => navigate('/chats')}>
              <div className="sidebar-avatar-container">
                <div className="sidebar-avatar-img" style={{ background: 'linear-gradient(160deg, #64C4BC, #C09559)', width: 34, height: 34, borderRadius: '50%' }} />
              </div>
              <span className="sidebar-new-chat-text">New Chat</span>
            </button>
          </div>
          <nav className="sidebar-nav">
            <button className="sidebar-nav-btn" onClick={() => navigate('/home')}>
              <div className={`sidebar-nav-icon${isActive('/home') || isActive('/ai-starters') ? ' active' : ''}`}>
                <img src={`${BASE}/icons/stars-01.svg`} alt="AI Starters" />
              </div>
              <span className={`sidebar-nav-text${isActive('/home') || isActive('/ai-starters') ? ' active' : ''}`}>AI Starters</span>
            </button>
            <button className="sidebar-nav-btn" onClick={() => navigate('/dashboard')}>
              <div className={`sidebar-nav-icon${isActive('/dashboard') ? ' active' : ''}`}>
                <img src={`${BASE}/icons/home-05.svg`} alt="Dashboard" />
              </div>
              <span className={`sidebar-nav-text${isActive('/dashboard') ? ' active' : ''}`}>Dashboard</span>
            </button>
            <button className="sidebar-nav-btn" onClick={() => navigate('/worklist')}>
              <div className={`sidebar-nav-icon${isActive('/worklist') ? ' active' : ''}`}>
                <img src={`${BASE}/icons/clipboard-check.svg`} alt="Worklist" />
              </div>
              <span className={`sidebar-nav-text${isActive('/worklist') ? ' active' : ''}`}>Worklist</span>
            </button>
            <button className="sidebar-nav-btn" onClick={() => navigate('/marketplace')}>
              <div className={`sidebar-nav-icon${isActive('/marketplace') ? ' active' : ''}`}>
                <img src={`${BASE}/icons/grid-01.svg`} alt="Marketplace" />
              </div>
              <span className={`sidebar-nav-text${isActive('/marketplace') ? ' active' : ''}`}>Marketplace</span>
            </button>
            <button className="sidebar-nav-btn" onClick={() => navigate('/favorites')}>
              <div className={`sidebar-nav-icon${isActive('/favorites') ? ' active' : ''}`}>
                <img src={`${BASE}/icons/layers-three-02.svg`} alt="Favorites" />
              </div>
              <span className={`sidebar-nav-text${isActive('/favorites') ? ' active' : ''}`}>Favorites</span>
            </button>
          </nav>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-middle-content">
            <div className="sidebar-divider"><div className="sidebar-divider-line" /></div>
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
                <span className="sidebar-section-title">Projects</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="Toggle" className="sidebar-section-chevron" style={{ transform: projectsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
              </button>
              {projectsExpanded && (
                <div className="sidebar-section-list">
                  <div className="sidebar-section-item">
                    <button className="sidebar-section-item-btn" onClick={() => navigate('/projects')}>
                      <img src={`${BASE}/icons/folder-plus.svg`} alt="Create" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Create Project</span>
                    </button>
                  </div>
                  <div className="sidebar-section-item">
                    <button className="sidebar-section-item-btn" onClick={() => navigate('/projects')}>
                      <img src={`${BASE}/icons/folder-check.svg`} alt="Project" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Technology Rein…</span>
                    </button>
                    <div className="sidebar-section-item-actions">
                      <img src={`${BASE}/icons/chevron-down.svg`} alt="Expand" className="sidebar-section-item-chevron" />
                    </div>
                  </div>
                  <div className="sidebar-section-item">
                    <button className="sidebar-section-item-btn" onClick={() => navigate('/projects')}>
                      <img src={`${BASE}/icons/folder-check.svg`} alt="Project" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Technology Reinve…</span>
                    </button>
                  </div>
                  <div className="sidebar-section-item">
                    <button className="sidebar-section-item-btn" onClick={() => navigate('/projects')}>
                      <img src={`${BASE}/icons/folder-check.svg`} alt="Project" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Technology Reinve…</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
            <div className="sidebar-divider"><div className="sidebar-divider-line" /></div>
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
                <span className="sidebar-section-title">Recent Chats</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="Toggle" className="sidebar-section-chevron" style={{ transform: chatsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
              </button>
              {chatsExpanded && (
                <div className="sidebar-section-list">
                  <div className="sidebar-section-item">
                    <button className="sidebar-section-item-btn" onClick={() => navigate('/chats')}>
                      <img src={`${BASE}/icons/message-plus-circle.svg`} alt="New Chat" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Start new chat</span>
                    </button>
                  </div>
                  <div className="sidebar-section-item">
                    <button className="sidebar-section-item-btn" onClick={() => navigate('/chats')}>
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Technology Reinve…</span>
                    </button>
                  </div>
                  <div className="sidebar-section-item">
                    <button className="sidebar-section-item-btn" onClick={() => navigate('/chats')}>
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Technology Reinve…</span>
                    </button>
                  </div>
                  <div className="sidebar-section-item">
                    <button className="sidebar-section-item-btn" onClick={() => navigate('/chats')}>
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Technology Reinve…</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
            <div className="sidebar-divider"><div className="sidebar-divider-line" /></div>
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setArchivesExpanded(!archivesExpanded)}>
                <span className="sidebar-section-title">Archives</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="Toggle" className="sidebar-section-chevron" style={{ transform: archivesExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }} />
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar-container">
              <div className="sidebar-user-avatar">
                <div style={{ width: 42, height: 42, borderRadius: '50%', background: '#E0E0E0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 500, color: '#666' }}>MH</div>
              </div>
              <span className="sidebar-user-status" />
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
      <button className="ai-chat-btn" onClick={() => navigate('/chats')}>
        <img src={`${BASE}/icons/stars-01.svg`} alt="AI Chat" style={{ width: 28, height: 28, filter: 'brightness(0) invert(1)' }} />
      </button>
    </div>
  );
};

export default Layout;