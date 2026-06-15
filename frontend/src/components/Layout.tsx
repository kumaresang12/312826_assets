import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivesOpen, setArchivesOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <div className="logo-icon-wrapper">
            <div className="logo-icon-outer" />
            <div className="logo-icon-inner" />
          </div>
          <div className="logo-text-wrapper">
            <span className="logo-text-re">RE</span>
            <span className="logo-text-invention">INVENTION.AI</span>
          </div>
        </div>
        <div className="header-actions">
          <button className="header-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" className="header-icon" />
          </button>
          <button className="header-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/moon-01.svg`} alt="theme" className="header-icon" />
          </button>
          <button className="header-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" className="header-icon" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <button className={`nav-icon-btn ${isActive('/dashboard') ? 'active' : ''}`} onClick={() => navigate('/dashboard')}>
              <img src={`${BASE}/icons/stars-01.svg`} alt="AI Starters" className="nav-icon" style={{ filter: isActive('/dashboard') ? 'brightness(0) invert(1)' : 'none' }} />
            </button>
          </div>
          <nav className="sidebar-nav">
            <button className={`nav-item ${isActive('/dashboard') ? 'active' : ''}`} onClick={() => navigate('/dashboard')}>
              <div className="nav-icon-wrapper">
                <img src={`${BASE}/icons/home-05.svg`} alt="dashboard" className="nav-icon" />
              </div>
              <span className="nav-text">Dashboard</span>
            </button>
            <button className={`nav-item ${isActive('/worklist') ? 'active' : ''}`} onClick={() => navigate('/worklist')}>
              <div className="nav-icon-wrapper">
                <img src={`${BASE}/icons/clipboard-check.svg`} alt="worklist" className="nav-icon" />
              </div>
              <span className="nav-text">Worklist</span>
            </button>
            <button className={`nav-item ${isActive('/marketplace') ? 'active' : ''}`} onClick={() => navigate('/marketplace')}>
              <div className="nav-icon-wrapper">
                <img src={`${BASE}/icons/grid-01.svg`} alt="marketplace" className="nav-icon" />
              </div>
              <span className="nav-text">Marketplace</span>
            </button>
            <button className={`nav-item ${isActive('/favorites') ? 'active' : ''}`} onClick={() => navigate('/favorites')}>
              <div className="nav-icon-wrapper">
                <img src={`${BASE}/icons/layers-three-02.svg`} alt="favorites" className="nav-icon" />
              </div>
              <span className="nav-text">Favorites</span>
            </button>
          </nav>
        </div>
        <div className="sidebar-sections">
          <div className="section-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span className="section-title">Projects</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" className={`section-chevron ${!projectsOpen ? 'collapsed' : ''}`} />
            </button>
            {projectsOpen && (
              <div className="section-items">
                <div className="section-item" onClick={() => navigate('/projects')}>
                  <div className="section-item-left">
                    <img src={`${BASE}/icons/folder-plus.svg`} alt="create" className="section-item-icon" />
                    <span className="section-item-text">Create Project</span>
                  </div>
                </div>
                <div className="section-item">
                  <div className="section-item-left">
                    <img src={`${BASE}/icons/folder-check.svg`} alt="project" className="section-item-icon" />
                    <span className="section-item-text">Technology Reinvention ...</span>
                  </div>
                </div>
                <div className="section-item">
                  <div className="section-item-left">
                    <img src={`${BASE}/icons/folder-check.svg`} alt="project" className="section-item-icon" />
                    <span className="section-item-text">Technology Reinvention ...</span>
                  </div>
                </div>
                <div className="section-item">
                  <div className="section-item-left">
                    <img src={`${BASE}/icons/folder-check.svg`} alt="project" className="section-item-icon" />
                    <span className="section-item-text">Technology Reinvention ...</span>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="section-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span className="section-title">Recent Chats</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" className={`section-chevron ${!chatsOpen ? 'collapsed' : ''}`} style={{ transform: chatsOpen ? 'rotate(180deg)' : 'rotate(0deg)' }} />
            </button>
            {chatsOpen && (
              <div className="section-items">
                <div className="section-item" onClick={() => navigate('/chat')}>
                  <div className="section-item-left">
                    <img src={`${BASE}/icons/message-plus-circle.svg`} alt="new chat" className="section-item-icon" />
                    <span className="section-item-text">Start new chat</span>
                  </div>
                </div>
                <div className="section-item">
                  <div className="section-item-left">
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" className="section-item-icon" />
                    <span className="section-item-text">Technology Reinvention ...</span>
                  </div>
                </div>
                <div className="section-item">
                  <div className="section-item-left">
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" className="section-item-icon" />
                    <span className="section-item-text">Technology Reinvention ...</span>
                  </div>
                </div>
                <div className="section-item">
                  <div className="section-item-left">
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" className="section-item-icon" />
                    <span className="section-item-text">Technology Reinvention ...</span>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="section-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setArchivesOpen(!archivesOpen)}>
              <span className="section-title">Archives</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" className={`section-chevron`} style={{ transform: 'rotate(-90deg)' }} />
            </button>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar-wrapper">
              <div className="user-avatar" />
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
        {children}
        <footer className="page-footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}