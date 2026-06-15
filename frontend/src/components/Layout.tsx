import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE, create_chat } from '../api-client';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  const handleNewChat = async () => {
    try {
      const chat = await create_chat({});
      navigate(`/chat/${chat.id}`);
    } catch (e) { console.error(e); }
  };
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/group-2061-3.svg`} alt="logo" className="header-logo-icon" />
          <span className="header-logo-text"><span>RE</span><span>INVENTION.AI</span></span>
        </div>
        <div className="header-actions">
          <button className="header-action-btn"><img src={`${BASE}/icons/search-lg.svg`} alt="search" /></button>
          <button className="header-action-btn"><img src={`${BASE}/icons/moon-01.svg`} alt="theme" /></button>
          <button className="header-action-btn"><img src={`${BASE}/icons/bell-01.svg`} alt="notifications" /><span className="header-action-badge" /></button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <div className="sidebar-nav">
              <div className="sidebar-nav-icons">
                <div className={`sidebar-nav-icon-wrapper ${isActive('/dashboard') ? 'active' : ''}`} onClick={() => navigate('/dashboard')}>
                  <img src={`${BASE}/icons/stars-01.svg`} alt="AI Starters" style={{ filter: isActive('/dashboard') ? 'brightness(0) invert(1)' : 'none' }} />
                </div>
                <div className="sidebar-nav-menus">
                  <img src={`${BASE}/icons/home-05.svg`} alt="Dashboard" style={{ cursor: 'pointer' }} onClick={() => navigate('/dashboard')} />
                  <img src={`${BASE}/icons/clipboard-check.svg`} alt="Worklist" style={{ cursor: 'pointer' }} onClick={() => navigate('/worklist')} />
                  <img src={`${BASE}/icons/grid-01.svg`} alt="Marketplace" style={{ cursor: 'pointer' }} onClick={() => navigate('/marketplace')} />
                  <img src={`${BASE}/icons/layers-three-02.svg`} alt="Projects" style={{ cursor: 'pointer' }} onClick={() => navigate('/projects')} />
                </div>
              </div>
              <div className="sidebar-nav-text">
                <span className="sidebar-nav-text-item" onClick={() => navigate('/dashboard')}>AI Starters</span>
                <span className="sidebar-nav-text-item muted" onClick={() => navigate('/dashboard')}>Dashboard</span>
                <span className="sidebar-nav-text-item muted" onClick={() => navigate('/worklist')}>Worklist</span>
                <span className="sidebar-nav-text-item muted" onClick={() => navigate('/marketplace')}>Marketplace</span>
                <span className="sidebar-nav-text-item muted" onClick={() => navigate('/favorites')}>Favorites</span>
              </div>
            </div>
          </div>
        </div>
        <div className="sidebar-margin">
          <div className="sidebar-margin-content">
            <div className="sidebar-section">
              <div className="sidebar-divider" />
              <div className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
                <span className="sidebar-section-title">Projects</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="sidebar-section-chevron" style={{ transform: projectsOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
              </div>
              {projectsOpen && (
                <div className="sidebar-project-list">
                  <div className="sidebar-project-item" onClick={() => navigate('/projects')}>
                    <img src={`${BASE}/icons/folder-plus.svg`} alt="add" className="sidebar-project-icon" />
                    <span className="sidebar-project-name">Create Project</span>
                  </div>
                  <div className="sidebar-project-item">
                    <img src={`${BASE}/icons/folder-check.svg`} alt="project" className="sidebar-project-icon" />
                    <span className="sidebar-project-name">Technology Reinvention ...</span>
                  </div>
                  <div className="sidebar-project-item">
                    <img src={`${BASE}/icons/folder-check.svg`} alt="project" className="sidebar-project-icon" />
                    <span className="sidebar-project-name">Technology Reinvention ...</span>
                  </div>
                  <div className="sidebar-project-item">
                    <img src={`${BASE}/icons/folder-check.svg`} alt="project" className="sidebar-project-icon" />
                    <span className="sidebar-project-name">Technology Reinvention ...</span>
                  </div>
                </div>
              )}
            </div>
            <div className="sidebar-section">
              <div className="sidebar-divider" />
              <div className="sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)}>
                <span className="sidebar-section-title">Recent Chats</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="sidebar-section-chevron" style={{ transform: chatsOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
              </div>
              {chatsOpen && (
                <div className="sidebar-project-list">
                  <div className="sidebar-project-item" onClick={handleNewChat}>
                    <img src={`${BASE}/icons/message-plus-circle.svg`} alt="add" className="sidebar-project-icon" />
                    <span className="sidebar-project-name">Start new chat</span>
                  </div>
                  <div className="sidebar-project-item" onClick={() => navigate('/chat')}>
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" className="sidebar-project-icon" />
                    <span className="sidebar-project-name">Technology Reinvention ...</span>
                  </div>
                  <div className="sidebar-project-item">
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" className="sidebar-project-icon" />
                    <span className="sidebar-project-name">Technology Reinvention ...</span>
                  </div>
                  <div className="sidebar-project-item">
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" className="sidebar-project-icon" />
                    <span className="sidebar-project-name">Technology Reinvention ...</span>
                  </div>
                </div>
              )}
            </div>
            <div className="sidebar-section">
              <div className="sidebar-divider" />
              <div className="sidebar-section-header" onClick={() => navigate('/chat?is_archived=true')}>
                <span className="sidebar-section-title">Archives</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="sidebar-section-chevron" style={{ transform: 'rotate(-90deg)' }} />
              </div>
            </div>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">
              <div className="sidebar-user-avatar-img" />
              <div className="sidebar-user-status" />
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
        <footer className="footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}