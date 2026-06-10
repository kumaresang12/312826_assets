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
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  const handleNewChat = async () => {
    try {
      const chat = await create_chat({ title: 'New Chat' });
      navigate(`/chat?id=${chat.id}`);
    } catch (e) { console.error(e); }
  };
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src="/icons/group-2061-3.svg" alt="logo" className="header-logo-icon" />
          <div className="header-logo-text">
            <span className="re">RE</span><span className="invention">INVENTION.AI</span>
          </div>
        </div>
        <div className="header-actions">
          <button className="header-action-btn" onClick={() => {}}>
            <img src="/icons/search-lg.svg" alt="search" />
          </button>
          <button className="header-action-btn" onClick={() => {}}>
            <img src="/icons/moon-01.svg" alt="theme" />
          </button>
          <button className="header-action-btn" onClick={() => {}}>
            <img src="/icons/bell-01.svg" alt="notifications" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="sidebar-nav">
            <div className="sidebar-nav-icons">
              <button className={`nav-icon-btn ${isActive('/dashboard') ? 'active' : ''}`} onClick={() => navigate('/dashboard')}>
                <img src="/icons/stars-01.svg" alt="AI Starters" />
              </button>
            </div>
            <div className="sidebar-nav-menu">
              <img src="/icons/home-05.svg" alt="dashboard" onClick={() => navigate('/dashboard')} style={{ cursor: 'pointer' }} />
              <img src="/icons/clipboard-check.svg" alt="worklist" onClick={() => navigate('/worklist')} style={{ cursor: 'pointer' }} />
              <img src="/icons/grid-01.svg" alt="marketplace" onClick={() => navigate('/marketplace')} style={{ cursor: 'pointer' }} />
              <img src="/icons/layers-three-02.svg" alt="projects" onClick={() => navigate('/projects')} style={{ cursor: 'pointer' }} />
            </div>
          </div>
          <div className="sidebar-nav-labels">
            <div className={`nav-label-item ${isActive('/dashboard') ? 'active' : ''}`} onClick={() => navigate('/dashboard')}>AI Starters</div>
            <div className={`nav-label-item ${isActive('/dashboard') ? '' : ''}`} onClick={() => navigate('/dashboard')}>Dashboard</div>
            <div className={`nav-label-item ${isActive('/worklist') ? 'active' : ''}`} onClick={() => navigate('/worklist')}>Worklist</div>
            <div className={`nav-label-item ${isActive('/marketplace') ? 'active' : ''}`} onClick={() => navigate('/marketplace')}>Marketplace</div>
            <div className={`nav-label-item ${isActive('/favorites') ? 'active' : ''}`} onClick={() => navigate('/favorites')}>Favorites</div>
          </div>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-middle-content">
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
                <span className="section-title">Projects</span>
                <img src="/icons/chevron-down.svg" alt="expand" className={`section-chevron ${!projectsExpanded ? 'collapsed' : ''}`} style={{ width: 16, height: 16 }} />
              </button>
              {projectsExpanded && (
                <div className="section-list">
                  <button className="section-item" onClick={() => {}}>
                    <div className="section-item-content">
                      <img src="/icons/folder-plus.svg" alt="add" className="section-item-icon" />
                      <span className="section-item-text">Create Project</span>
                    </div>
                  </button>
                  <button className="section-item" onClick={() => navigate('/projects/1')}>
                    <div className="section-item-content">
                      <img src="/icons/folder-check.svg" alt="project" className="section-item-icon" />
                      <span className="section-item-text">Technology Reinvention ...</span>
                    </div>
                  </button>
                  <button className="section-item" onClick={() => navigate('/projects/2')}>
                    <div className="section-item-content">
                      <img src="/icons/folder-check.svg" alt="project" className="section-item-icon" />
                      <span className="section-item-text">Technology Reinvention ...</span>
                    </div>
                  </button>
                  <button className="section-item" onClick={() => navigate('/projects/3')}>
                    <div className="section-item-content">
                      <img src="/icons/folder-check.svg" alt="project" className="section-item-icon" />
                      <span className="section-item-text">Technology Reinvention ...</span>
                    </div>
                  </button>
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
                <span className="section-title">Recent Chats</span>
                <img src="/icons/chevron-down.svg" alt="expand" className={`section-chevron ${!chatsExpanded ? 'collapsed' : ''}`} style={{ width: 16, height: 16 }} />
              </button>
              {chatsExpanded && (
                <div className="section-list">
                  <button className="section-item" onClick={handleNewChat}>
                    <div className="section-item-content">
                      <img src="/icons/message-plus-circle.svg" alt="add" className="section-item-icon" />
                      <span className="section-item-text">Start new chat</span>
                    </div>
                  </button>
                  <button className="section-item" onClick={() => navigate('/chat?id=1')}>
                    <div className="section-item-content">
                      <img src="/icons/message-circle-01.svg" alt="chat" className="section-item-icon" />
                      <span className="section-item-text">Technology Reinvention ...</span>
                    </div>
                  </button>
                  <button className="section-item" onClick={() => navigate('/chat?id=2')}>
                    <div className="section-item-content">
                      <img src="/icons/message-circle-01.svg" alt="chat" className="section-item-icon" />
                      <span className="section-item-text">Technology Reinvention ...</span>
                    </div>
                  </button>
                  <button className="section-item" onClick={() => navigate('/chat?id=3')}>
                    <div className="section-item-content">
                      <img src="/icons/message-circle-01.svg" alt="chat" className="section-item-icon" />
                      <span className="section-item-text">Technology Reinvention ...</span>
                    </div>
                  </button>
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="section-header" onClick={() => setArchivesExpanded(!archivesExpanded)}>
                <span className="section-title">Archives</span>
                <img src="/icons/chevron-down.svg" alt="expand" className={`section-chevron ${!archivesExpanded ? 'collapsed' : ''}`} style={{ width: 16, height: 16, transform: archivesExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar">
              <div className="user-avatar-img" />
              <span className="user-status" />
            </div>
            <div className="user-info">
              <span className="user-name">Matthew Hogger</span>
              <span className="user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="main-inner">{children}</div>
      </main>
    </div>
  );
}