import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(false);

  const isActive = (path: string) => location.pathname === path || (path === '/ai-starters' && location.pathname === '/');

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/group-2061-3.svg`} alt="Logo" className="header-logo-icon" />
          <span className="header-logo-text">
            <span>RE</span><span>INVENTION.AI</span>
          </span>
        </div>
        <div className="header-actions">
          <button className="header-action-btn">
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" />
          </button>
          <button className="header-action-btn notification-btn">
            <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" />
            <span className="notification-badge"></span>
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <nav className="sidebar-nav">
          <div className="sidebar-nav-main">
            <div className="nav-item" onClick={() => navigate('/ai-starters')}>
              <div className={`nav-item-icon ${isActive('/ai-starters') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/stars-01.svg`} alt="" />
              </div>
              <span className={`nav-item-text ${isActive('/ai-starters') ? 'active' : ''}`}>AI Starters</span>
            </div>
            <div className="nav-item" onClick={() => navigate('/dashboard')}>
              <div className={`nav-item-icon ${isActive('/dashboard') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/home-05.svg`} alt="" />
              </div>
              <span className={`nav-item-text ${isActive('/dashboard') ? 'active' : ''}`}>Dashboard</span>
            </div>
            <div className="nav-item" onClick={() => navigate('/worklist')}>
              <div className={`nav-item-icon ${isActive('/worklist') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/clipboard-check.svg`} alt="" />
              </div>
              <span className={`nav-item-text ${isActive('/worklist') ? 'active' : ''}`}>Worklist</span>
            </div>
            <div className="nav-item" onClick={() => navigate('/marketplace')}>
              <div className={`nav-item-icon ${isActive('/marketplace') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/grid-01.svg`} alt="" />
              </div>
              <span className={`nav-item-text ${isActive('/marketplace') ? 'active' : ''}`}>Marketplace</span>
            </div>
            <div className="nav-item" onClick={() => navigate('/favorites')}>
              <div className={`nav-item-icon ${isActive('/favorites') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/layers-three-02.svg`} alt="" />
              </div>
              <span className={`nav-item-text ${isActive('/favorites') ? 'active' : ''}`}>Favorites</span>
            </div>
          </div>
        </nav>
        <div className="sidebar-middle">
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span className="sidebar-section-title">Projects</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="" className={`sidebar-section-chevron ${!projectsExpanded ? 'collapsed' : ''}`} />
            </button>
            {projectsExpanded && (
              <div className="sidebar-section-list">
                <div className="sidebar-list-item" onClick={() => navigate('/projects')}>
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/folder-plus.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Create Project</span>
                  </div>
                </div>
                <div className="sidebar-list-item">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/folder-check.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                  </div>
                </div>
                <div className="sidebar-list-item">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/folder-check.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                  </div>
                </div>
                <div className="sidebar-list-item">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/folder-check.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span className="sidebar-section-title">Recent Chats</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="" className={`sidebar-section-chevron ${!chatsExpanded ? 'collapsed' : ''}`} />
            </button>
            {chatsExpanded && (
              <div className="sidebar-section-list">
                <div className="sidebar-list-item" onClick={() => navigate('/chat')}>
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/message-plus-circle.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Start new chat</span>
                  </div>
                </div>
                <div className="sidebar-list-item">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                  </div>
                </div>
                <div className="sidebar-list-item">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                  </div>
                </div>
                <div className="sidebar-list-item">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setArchivesExpanded(!archivesExpanded)}>
              <span className="sidebar-section-title">Archives</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="" className={`sidebar-section-chevron ${!archivesExpanded ? 'collapsed' : ''}`} style={{ transform: 'rotate(-90deg)' }} />
            </button>
          </div>
        </div>
        <div className="sidebar-footer">
          <div className="user-profile" onClick={() => navigate('/profile')}>
            <div className="user-avatar-container">
              <div className="user-avatar"></div>
              <span className="user-status-indicator"></span>
            </div>
            <div className="user-info">
              <span className="user-name">Matthew Hogger</span>
              <span className="user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="page-content">
          {children}
        </div>
        <footer className="page-footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}