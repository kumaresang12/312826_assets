import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(false);
  const isActive = (path: string) => location.pathname === path;
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${import.meta.env.BASE_URL}icons/group-2061-3.svg`} alt="logo" style={{width:'24px',height:'24px'}} />
          <span className="header-logo-text">
            <span>RE</span><span>INVENTION.AI</span>
          </span>
        </div>
        <div className="header-actions">
          <button className="header-btn" onClick={() => {}}>
            <img src={`${import.meta.env.BASE_URL}icons/search-lg.svg`} alt="search" style={{width:'20px',height:'20px'}} />
          </button>
          <button className="header-btn" onClick={() => {}}>
            <img src={`${import.meta.env.BASE_URL}icons/moon-01.svg`} alt="theme" style={{width:'20px',height:'20px'}} />
          </button>
          <button className="header-btn" onClick={() => {}}>
            <img src={`${import.meta.env.BASE_URL}icons/bell-01.svg`} alt="notifications" style={{width:'20px',height:'20px'}} />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <button className="sidebar-ai-btn" onClick={() => navigate('/')}>
            <img src={`${import.meta.env.BASE_URL}icons/stars-01.svg`} alt="AI" style={{width:'22px',height:'22px'}} />
          </button>
          <nav className="sidebar-nav">
            <button className="sidebar-nav-item" onClick={() => navigate('/')}>
              <div className="sidebar-nav-icon">
                <img src={`${import.meta.env.BASE_URL}icons/home-05.svg`} alt="dashboard" />
              </div>
              <span className={`sidebar-nav-text ${isActive('/') ? 'active' : ''}`}>Dashboard</span>
            </button>
            <button className="sidebar-nav-item" onClick={() => navigate('/worklist')}>
              <div className="sidebar-nav-icon">
                <img src={`${import.meta.env.BASE_URL}icons/clipboard-check.svg`} alt="worklist" />
              </div>
              <span className={`sidebar-nav-text ${isActive('/worklist') || isActive('/worklist/grouped') ? 'active' : ''}`}>Worklist</span>
            </button>
            <button className="sidebar-nav-item" onClick={() => navigate('/marketplace')}>
              <div className="sidebar-nav-icon">
                <img src={`${import.meta.env.BASE_URL}icons/grid-01.svg`} alt="marketplace" />
              </div>
              <span className={`sidebar-nav-text ${isActive('/marketplace') ? 'active' : ''}`}>Marketplace</span>
            </button>
            <button className="sidebar-nav-item" onClick={() => navigate('/favorites')}>
              <div className="sidebar-nav-icon">
                <img src={`${import.meta.env.BASE_URL}icons/layers-three-02.svg`} alt="favorites" />
              </div>
              <span className={`sidebar-nav-text ${isActive('/favorites') ? 'active' : ''}`}>Favorites</span>
            </button>
          </nav>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span className="sidebar-section-title">Projects</span>
              <img src={`${import.meta.env.BASE_URL}icons/chevron-down.svg`} alt="expand" className="sidebar-section-chevron" style={{transform: projectsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)'}} />
            </button>
            {projectsExpanded && (
              <div className="sidebar-section-list">
                <button className="sidebar-item" onClick={() => navigate('/projects')}>
                  <img src={`${import.meta.env.BASE_URL}icons/folder-plus.svg`} alt="add" className="sidebar-item-icon" />
                  <span className="sidebar-item-text">Create Project</span>
                </button>
                <button className="sidebar-item" onClick={() => navigate('/projects/1')}>
                  <img src={`${import.meta.env.BASE_URL}icons/folder-check.svg`} alt="project" className="sidebar-item-icon" />
                  <span className="sidebar-item-text">Technology Reinvention ...</span>
                </button>
                <button className="sidebar-item" onClick={() => navigate('/projects/2')}>
                  <img src={`${import.meta.env.BASE_URL}icons/folder-check.svg`} alt="project" className="sidebar-item-icon" />
                  <span className="sidebar-item-text">Technology Reinvention ...</span>
                </button>
                <button className="sidebar-item" onClick={() => navigate('/projects/3')}>
                  <img src={`${import.meta.env.BASE_URL}icons/folder-check.svg`} alt="project" className="sidebar-item-icon" />
                  <span className="sidebar-item-text">Technology Reinvention ...</span>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span className="sidebar-section-title">Recent Chats</span>
              <img src={`${import.meta.env.BASE_URL}icons/chevron-down.svg`} alt="expand" className="sidebar-section-chevron" style={{transform: chatsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)'}} />
            </button>
            {chatsExpanded && (
              <div className="sidebar-section-list">
                <button className="sidebar-item" onClick={() => {}}>
                  <img src={`${import.meta.env.BASE_URL}icons/message-plus-circle.svg`} alt="add" className="sidebar-item-icon" />
                  <span className="sidebar-item-text">Start new chat</span>
                </button>
                <button className="sidebar-item" onClick={() => navigate('/chats/1')}>
                  <img src={`${import.meta.env.BASE_URL}icons/message-circle-01.svg`} alt="chat" className="sidebar-item-icon" />
                  <span className="sidebar-item-text">Technology Reinvention ...</span>
                </button>
                <button className="sidebar-item" onClick={() => navigate('/chats/2')}>
                  <img src={`${import.meta.env.BASE_URL}icons/message-circle-01.svg`} alt="chat" className="sidebar-item-icon" />
                  <span className="sidebar-item-text">Technology Reinvention ...</span>
                </button>
                <button className="sidebar-item" onClick={() => navigate('/chats/3')}>
                  <img src={`${import.meta.env.BASE_URL}icons/message-circle-01.svg`} alt="chat" className="sidebar-item-icon" />
                  <span className="sidebar-item-text">Technology Reinvention ...</span>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setArchivesExpanded(!archivesExpanded)}>
              <span className="sidebar-section-title">Archives</span>
              <img src={`${import.meta.env.BASE_URL}icons/chevron-down.svg`} alt="expand" className="sidebar-section-chevron" style={{transform: archivesExpanded ? 'rotate(0deg)' : 'rotate(-90deg)'}} />
            </button>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="sidebar-avatar">
              <div className="sidebar-avatar-img" />
              <span className="sidebar-avatar-status" />
            </div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">Matthew Hogger</div>
              <div className="sidebar-user-role">Solution Architect</div>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="page-container">{children}</div>
        <footer className="page-footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}