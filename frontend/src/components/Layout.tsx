import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivesOpen, setArchivesOpen] = useState(false);
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${import.meta.env.BASE_URL}/icons/group-2061-3.svg`} alt="logo" className="header-logo-icon" />
          <span className="header-logo-text"><span>RE</span><span>INVENTION.AI</span></span>
        </div>
        <div className="header-actions">
          <div className="header-action-btn">
            <img src={`${import.meta.env.BASE_URL}/icons/search-lg.svg`} alt="search" />
          </div>
          <div className="header-action-btn">
            <img src={`${import.meta.env.BASE_URL}/icons/moon-01.svg`} alt="theme" />
          </div>
          <div className="header-action-btn">
            <img src={`${import.meta.env.BASE_URL}/icons/bell-01.svg`} alt="notifications" />
            <div className="header-notification-badge" />
          </div>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <div style={{display:'flex',gap:'0'}}>
              <div className="sidebar-nav-icons">
                <div className="sidebar-ai-btn" onClick={() => navigate('/ai-starters')}>
                  <img src={`${import.meta.env.BASE_URL}/icons/stars-01.svg`} alt="AI Starters" style={{width:'22px',height:'22px',filter:'brightness(0) invert(1)'}} />
                </div>
                <div className="sidebar-menu-icons">
                  <img src={`${import.meta.env.BASE_URL}/icons/home-05.svg`} alt="Dashboard" className="sidebar-menu-icon" onClick={() => navigate('/dashboard')} />
                  <img src={`${import.meta.env.BASE_URL}/icons/clipboard-check.svg`} alt="Worklist" className="sidebar-menu-icon" onClick={() => navigate('/worklist')} />
                  <img src={`${import.meta.env.BASE_URL}/icons/grid-01.svg`} alt="Marketplace" className="sidebar-menu-icon" onClick={() => navigate('/marketplace')} />
                  <img src={`${import.meta.env.BASE_URL}/icons/layers-three-02.svg`} alt="Favorites" className="sidebar-menu-icon" onClick={() => navigate('/favorites')} />
                </div>
              </div>
              <div className="sidebar-nav-labels">
                <div className={`sidebar-nav-label ${isActive('/ai-starters') ? 'active' : ''}`} onClick={() => navigate('/ai-starters')}>AI Starters</div>
                <div className={`sidebar-nav-label ${isActive('/dashboard') ? 'active' : ''}`} onClick={() => navigate('/dashboard')}>Dashboard</div>
                <div className={`sidebar-nav-label ${isActive('/worklist') ? 'active' : ''}`} onClick={() => navigate('/worklist')}>Worklist</div>
                <div className={`sidebar-nav-label ${isActive('/marketplace') ? 'active' : ''}`} onClick={() => navigate('/marketplace')}>Marketplace</div>
                <div className={`sidebar-nav-label ${isActive('/favorites') ? 'active' : ''}`} onClick={() => navigate('/favorites')}>Favorites</div>
              </div>
            </div>
          </div>
        </div>
        <div className="sidebar-middle" style={{marginTop:'32px'}}>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span className="sidebar-section-title">Projects</span>
              <img src={`${import.meta.env.BASE_URL}/icons/chevron-down.svg`} alt="toggle" className="sidebar-section-arrow" style={{transform: projectsOpen ? 'rotate(0deg)' : 'rotate(-90deg)'}} />
            </div>
            {projectsOpen && (
              <div className="sidebar-section-list">
                <div className="sidebar-section-item" onClick={() => navigate('/projects')}>
                  <div className="sidebar-section-item-content">
                    <img src={`${import.meta.env.BASE_URL}/icons/folder-plus.svg`} alt="add" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Create Project</span>
                  </div>
                </div>
                <div className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${import.meta.env.BASE_URL}/icons/folder-check.svg`} alt="project" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                  </div>
                </div>
                <div className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${import.meta.env.BASE_URL}/icons/folder-check.svg`} alt="project" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                  </div>
                </div>
                <div className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${import.meta.env.BASE_URL}/icons/folder-check.svg`} alt="project" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="sidebar-divider" style={{marginTop:'17px'}} />
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span className="sidebar-section-title">Recent Chats</span>
              <img src={`${import.meta.env.BASE_URL}/icons/chevron-down.svg`} alt="toggle" className="sidebar-section-arrow" style={{transform: chatsOpen ? 'rotate(0deg)' : 'rotate(-90deg)'}} />
            </div>
            {chatsOpen && (
              <div className="sidebar-section-list">
                <div className="sidebar-section-item" onClick={() => navigate('/chats')}>
                  <div className="sidebar-section-item-content">
                    <img src={`${import.meta.env.BASE_URL}/icons/message-plus-circle.svg`} alt="add" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Start new chat</span>
                  </div>
                </div>
                <div className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${import.meta.env.BASE_URL}/icons/message-circle-01.svg`} alt="chat" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                  </div>
                </div>
                <div className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${import.meta.env.BASE_URL}/icons/message-circle-01.svg`} alt="chat" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                  </div>
                </div>
                <div className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${import.meta.env.BASE_URL}/icons/message-circle-01.svg`} alt="chat" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="sidebar-divider" style={{marginTop:'17px'}} />
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setArchivesOpen(!archivesOpen)}>
              <span className="sidebar-section-title">Archives</span>
              <img src={`${import.meta.env.BASE_URL}/icons/chevron-down.svg`} alt="toggle" className="sidebar-section-arrow" style={{transform: archivesOpen ? 'rotate(0deg)' : 'rotate(90deg)'}} />
            </div>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="sidebar-avatar">
              <div className="sidebar-avatar-img" />
              <div className="sidebar-avatar-status" />
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">Matthew Hogger</span>
              <span className="sidebar-user-role">Solution Architect</span>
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