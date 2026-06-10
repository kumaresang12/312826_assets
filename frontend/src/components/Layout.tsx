import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { create_chat } from '../api-client';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(false);
  const isActive = (path: string) => location.pathname === path;
  const handleNewChat = async () => {
    try {
      const chat = await create_chat({});
      navigate(`/chats/${chat.id}`);
    } catch (e) { console.error(e); }
  };
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <div className="header-logo-icon">
            <img src="/icons/group-2061-3.svg" alt="logo" style={{ width: '24px', height: '24px' }} />
          </div>
          <div className="header-logo-text">
            <span className="re">RE</span><span className="invention">INVENTION.AI</span>
          </div>
        </div>
        <div className="header-actions">
          <button className="header-btn" onClick={() => {}}>
            <img src="/icons/search-lg.svg" alt="search" style={{ width: '20px', height: '20px' }} />
          </button>
          <button className="header-btn" onClick={() => {}}>
            <img src="/icons/moon-01.svg" alt="theme" style={{ width: '20px', height: '20px' }} />
          </button>
          <button className="header-btn" onClick={() => {}}>
            <img src="/icons/bell-01.svg" alt="notifications" style={{ width: '20px', height: '20px' }} />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <div className="sidebar-nav-icons">
              <button className={`nav-icon-btn ${isActive('/') ? 'active' : ''}`} onClick={() => navigate('/')}>
                <img src="/icons/stars-01.svg" alt="AI Starters" style={{ width: '22px', height: '22px', filter: isActive('/') ? 'brightness(0) invert(1)' : 'none' }} />
              </button>
              <div className="sidebar-menu-icons">
                <button className="menu-icon-btn" onClick={() => navigate('/dashboard')}>
                  <img src="/icons/home-05.svg" alt="Dashboard" style={{ width: '22px', height: '22px' }} />
                </button>
                <button className="menu-icon-btn" onClick={() => navigate('/worklist')}>
                  <img src="/icons/clipboard-check.svg" alt="Worklist" style={{ width: '22px', height: '22px' }} />
                </button>
                <button className="menu-icon-btn" onClick={() => navigate('/marketplace')}>
                  <img src="/icons/grid-01.svg" alt="Marketplace" style={{ width: '22px', height: '22px' }} />
                </button>
                <button className="menu-icon-btn" onClick={() => navigate('/favorites')}>
                  <img src="/icons/layers-three-02.svg" alt="Favorites" style={{ width: '22px', height: '22px' }} />
                </button>
              </div>
            </div>
            <div className="sidebar-labels">
              <div className={`nav-label ${isActive('/') ? '' : 'secondary'}`}>AI Starters</div>
              <div className="nav-label secondary" style={{ marginTop: '16px' }}>Dashboard</div>
              <div className="nav-label secondary" style={{ marginTop: '23px' }}>Worklist</div>
              <div className="nav-label secondary" style={{ marginTop: '23px' }}>Marketplace</div>
              <div className="nav-label secondary" style={{ marginTop: '23px' }}>Favorites</div>
            </div>
          </div>
        </div>
        <div className="sidebar-sections">
          <div className="sidebar-sections-inner">
            <div className="section-divider" style={{ marginTop: '42px' }} />
            <div className="sidebar-section">
              <button className="section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
                <span>Projects</span>
                <img src="/icons/chevron-down.svg" alt="expand" style={{ width: '16px', height: '16px', transform: projectsExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }} />
              </button>
              {projectsExpanded && (
                <div className="section-items">
                  <button className="section-item" onClick={() => {}}>
                    <div className="section-item-content">
                      <img src="/icons/folder-plus.svg" alt="create" style={{ width: '14px', height: '14px' }} />
                      <span>Create Project</span>
                    </div>
                  </button>
                  <button className="section-item" onClick={() => navigate('/projects/1')}>
                    <div className="section-item-content">
                      <img src="/icons/folder-check.svg" alt="project" style={{ width: '14px', height: '14px' }} />
                      <span>Technology Reinvention ...</span>
                    </div>
                  </button>
                  <button className="section-item" onClick={() => navigate('/projects/2')}>
                    <div className="section-item-content">
                      <img src="/icons/folder-check.svg" alt="project" style={{ width: '14px', height: '14px' }} />
                      <span>Technology Reinvention ...</span>
                    </div>
                  </button>
                  <button className="section-item" onClick={() => navigate('/projects/3')}>
                    <div className="section-item-content">
                      <img src="/icons/folder-check.svg" alt="project" style={{ width: '14px', height: '14px' }} />
                      <span>Technology Reinvention ...</span>
                    </div>
                  </button>
                </div>
              )}
            </div>
            <div className="section-divider" />
            <div className="sidebar-section">
              <button className="section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
                <span>Recent Chats</span>
                <img src="/icons/chevron-down.svg" alt="expand" style={{ width: '16px', height: '16px', transform: chatsExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }} />
              </button>
              {chatsExpanded && (
                <div className="section-items">
                  <button className="section-item" onClick={handleNewChat}>
                    <div className="section-item-content">
                      <img src="/icons/message-plus-circle.svg" alt="new chat" style={{ width: '14px', height: '14px' }} />
                      <span>Start new chat</span>
                    </div>
                  </button>
                  <button className="section-item" onClick={() => navigate('/chats/1')}>
                    <div className="section-item-content">
                      <img src="/icons/message-circle-01.svg" alt="chat" style={{ width: '14px', height: '14px' }} />
                      <span>Technology Reinvention ...</span>
                    </div>
                  </button>
                  <button className="section-item" onClick={() => navigate('/chats/2')}>
                    <div className="section-item-content">
                      <img src="/icons/message-circle-01.svg" alt="chat" style={{ width: '14px', height: '14px' }} />
                      <span>Technology Reinvention ...</span>
                    </div>
                  </button>
                  <button className="section-item" onClick={() => navigate('/chats/3')}>
                    <div className="section-item-content">
                      <img src="/icons/message-circle-01.svg" alt="chat" style={{ width: '14px', height: '14px' }} />
                      <span>Technology Reinvention ...</span>
                    </div>
                  </button>
                </div>
              )}
            </div>
            <div className="section-divider" />
            <div className="sidebar-section">
              <button className="section-header" onClick={() => setArchivesExpanded(!archivesExpanded)}>
                <span>Archives</span>
                <img src="/icons/chevron-down.svg" alt="expand" style={{ width: '16px', height: '16px', transform: archivesExpanded ? 'rotate(180deg)' : 'rotate(-90deg)' }} />
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-footer">
          <div className="user-profile" onClick={() => {}}>
            <div className="user-avatar">
              <div className="avatar-bg">
                <div style={{ width: '34px', height: '34px', background: 'linear-gradient(180deg, #B7A8F9 0%, #FFD2D4 100%)', borderRadius: '50%' }} />
              </div>
              <span className="status-dot" />
            </div>
            <div className="user-info">
              <div className="user-name">Matthew Hogger</div>
              <div className="user-role">Solution Architect</div>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="main-inner">{children}</div>
        <footer className="footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}