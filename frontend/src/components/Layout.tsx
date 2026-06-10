import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const [projectsExpanded, setProjectsExpanded] = React.useState(true);
  const [chatsExpanded, setChatsExpanded] = React.useState(true);
  const [archivesExpanded, setArchivesExpanded] = React.useState(false);
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${import.meta.env.BASE_URL}/icons/group-2061-3.svg`} alt="logo" className="header-logo-icon" />
          <span className="header-logo-text"><span>RE</span><span>INVENTION.AI</span></span>
        </div>
        <div className="header-actions">
          <button className="header-action-btn">
            <img src={`${import.meta.env.BASE_URL}/icons/search-lg.svg`} alt="search" />
          </button>
          <button className="header-action-btn">
            <img src={`${import.meta.env.BASE_URL}/icons/moon-01.svg`} alt="theme" />
          </button>
          <button className="header-action-btn">
            <img src={`${import.meta.env.BASE_URL}/icons/bell-01.svg`} alt="notifications" />
            <span className="notification-badge"></span>
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <div style={{display:'flex',gap:'0'}}>
            <div className="sidebar-nav-icons">
              <NavLink to="/ai-starters" className={`sidebar-nav-icon-btn ${isActive('/ai-starters') ? 'active' : ''}`}>
                <img src={`${import.meta.env.BASE_URL}/icons/stars-01.svg`} alt="AI Starters" />
              </NavLink>
              <NavLink to="/dashboard" className={`sidebar-nav-icon-btn ${isActive('/dashboard') ? 'active' : ''}`}>
                <img src={`${import.meta.env.BASE_URL}/icons/home-05.svg`} alt="Dashboard" />
              </NavLink>
              <NavLink to="/worklist" className={`sidebar-nav-icon-btn ${isActive('/worklist') ? 'active' : ''}`}>
                <img src={`${import.meta.env.BASE_URL}/icons/clipboard-check.svg`} alt="Worklist" />
              </NavLink>
              <NavLink to="/marketplace" className={`sidebar-nav-icon-btn ${isActive('/marketplace') ? 'active' : ''}`}>
                <img src={`${import.meta.env.BASE_URL}/icons/grid-01.svg`} alt="Marketplace" />
              </NavLink>
              <NavLink to="/favorites" className={`sidebar-nav-icon-btn ${isActive('/favorites') ? 'active' : ''}`}>
                <img src={`${import.meta.env.BASE_URL}/icons/layers-three-02.svg`} alt="Favorites" />
              </NavLink>
            </div>
            <div className="sidebar-nav-labels">
              <NavLink to="/ai-starters" className={`sidebar-nav-label ${isActive('/ai-starters') ? 'active' : ''}`}>AI Starters</NavLink>
              <NavLink to="/dashboard" className={`sidebar-nav-label ${isActive('/dashboard') ? 'active' : ''}`}>Dashboard</NavLink>
              <NavLink to="/worklist" className={`sidebar-nav-label ${isActive('/worklist') ? 'active' : ''}`}>Worklist</NavLink>
              <NavLink to="/marketplace" className={`sidebar-nav-label ${isActive('/marketplace') ? 'active' : ''}`}>Marketplace</NavLink>
              <NavLink to="/favorites" className={`sidebar-nav-label ${isActive('/favorites') ? 'active' : ''}`}>Favorites</NavLink>
            </div>
          </div>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-middle-inner">
            <div className="sidebar-divider"></div>
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
                <span className="sidebar-section-title">Projects</span>
                <img src={`${import.meta.env.BASE_URL}/icons/chevron-down.svg`} alt="arrow" className="sidebar-section-arrow" style={{transform: projectsExpanded ? 'rotate(180deg)' : 'rotate(0deg)'}} />
              </button>
              {projectsExpanded && (
                <div className="sidebar-section-list">
                  <button className="sidebar-section-item">
                    <img src={`${import.meta.env.BASE_URL}/icons/folder-plus.svg`} alt="add" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Create Project</span>
                  </button>
                  <button className="sidebar-section-item">
                    <img src={`${import.meta.env.BASE_URL}/icons/folder-check.svg`} alt="project" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                  </button>
                  <button className="sidebar-section-item">
                    <img src={`${import.meta.env.BASE_URL}/icons/folder-check.svg`} alt="project" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                  </button>
                  <button className="sidebar-section-item">
                    <img src={`${import.meta.env.BASE_URL}/icons/folder-check.svg`} alt="project" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                  </button>
                </div>
              )}
            </div>
            <div className="sidebar-divider"></div>
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
                <span className="sidebar-section-title">Recent Chats</span>
                <img src={`${import.meta.env.BASE_URL}/icons/chevron-down.svg`} alt="arrow" className="sidebar-section-arrow" style={{transform: chatsExpanded ? 'rotate(0deg)' : 'rotate(180deg)'}} />
              </button>
              {chatsExpanded && (
                <div className="sidebar-section-list">
                  <button className="sidebar-section-item">
                    <img src={`${import.meta.env.BASE_URL}/icons/message-plus-circle.svg`} alt="add" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Start new chat</span>
                  </button>
                  <button className="sidebar-section-item">
                    <img src={`${import.meta.env.BASE_URL}/icons/message-circle-01.svg`} alt="chat" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                  </button>
                  <button className="sidebar-section-item">
                    <img src={`${import.meta.env.BASE_URL}/icons/message-circle-01.svg`} alt="chat" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                  </button>
                  <button className="sidebar-section-item">
                    <img src={`${import.meta.env.BASE_URL}/icons/message-circle-01.svg`} alt="chat" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                  </button>
                </div>
              )}
            </div>
            <div className="sidebar-divider"></div>
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setArchivesExpanded(!archivesExpanded)}>
                <span className="sidebar-section-title">Archives</span>
                <img src={`${import.meta.env.BASE_URL}/icons/chevron-down.svg`} alt="arrow" className="sidebar-section-arrow" style={{transform: archivesExpanded ? 'rotate(0deg)' : 'rotate(-90deg)'}} />
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">
              <div className="sidebar-user-avatar-img"></div>
              <span className="sidebar-user-status"></span>
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">Matthew Hogger</span>
              <span className="sidebar-user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="page-container">{children}</div>
        <footer className="footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}