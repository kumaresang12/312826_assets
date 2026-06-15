import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [projectsExpanded, setProjectsExpanded] = React.useState(true);
  const [chatsExpanded, setChatsExpanded] = React.useState(true);
  const [archivesExpanded, setArchivesExpanded] = React.useState(false);

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/group-2061-3.svg`} alt="logo" className="header-logo-icon" />
          <span className="header-logo-text"><span>RE</span>INVENTION.AI</span>
        </div>
        <div className="header-actions">
          <button className="header-action-btn">
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/moon-01.svg`} alt="theme" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <nav className="sidebar-nav">
          <div className="sidebar-nav-top">
            <Link to="/dashboard" className="sidebar-nav-icon-btn active">
              <img src={`${BASE}/icons/stars-01.svg`} alt="AI Starters" style={{ filter: isActive('/dashboard') ? 'brightness(0) invert(1)' : 'none' }} />
            </Link>
          </div>
          <div className="sidebar-nav-menus">
            <Link to="/dashboard" className="sidebar-nav-item">
              <img src={`${BASE}/icons/home-05.svg`} alt="dashboard" />
              <span className={`sidebar-nav-text ${isActive('/dashboard') ? 'active' : ''}`}>Dashboard</span>
            </Link>
            <Link to="/worklist" className="sidebar-nav-item">
              <img src={`${BASE}/icons/clipboard-check.svg`} alt="worklist" />
              <span className={`sidebar-nav-text ${isActive('/worklist') ? 'active' : ''}`}>Worklist</span>
            </Link>
            <Link to="/marketplace" className="sidebar-nav-item">
              <img src={`${BASE}/icons/grid-01.svg`} alt="marketplace" />
              <span className={`sidebar-nav-text ${isActive('/marketplace') ? 'active' : ''}`}>Marketplace</span>
            </Link>
            <Link to="/favorites" className="sidebar-nav-item">
              <img src={`${BASE}/icons/layers-three-02.svg`} alt="favorites" />
              <span className={`sidebar-nav-text ${isActive('/favorites') ? 'active' : ''}`}>Favorites</span>
            </Link>
          </div>
        </nav>
        <span className="sidebar-nav-text" style={{ marginLeft: 64, marginTop: 8 }}>AI Starters</span>
        <div className="sidebar-content">
          <div className="sidebar-content-inner">
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
                <span className="sidebar-section-title">Projects</span>
                <img
                  src={`${BASE}/icons/chevron-down.svg`}
                  alt="expand"
                  className="sidebar-section-icon"
                  style={{ transform: projectsExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
                />
              </button>
              {projectsExpanded && (
                <div className="sidebar-section-list">
                  <button className="sidebar-section-item" onClick={() => navigate('/projects')}>
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/folder-plus.svg`} alt="add" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Create Project</span>
                    </div>
                  </button>
                  <button className="sidebar-section-item">
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/folder-check.svg`} alt="project" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                    </div>
                  </button>
                  <button className="sidebar-section-item">
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/folder-check.svg`} alt="project" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                    </div>
                  </button>
                  <button className="sidebar-section-item">
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/folder-check.svg`} alt="project" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                    </div>
                  </button>
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
                <span className="sidebar-section-title">Recent Chats</span>
                <img
                  src={`${BASE}/icons/chevron-down.svg`}
                  alt="expand"
                  className="sidebar-section-icon"
                  style={{ transform: chatsExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
                />
              </button>
              {chatsExpanded && (
                <div className="sidebar-section-list">
                  <button className="sidebar-section-item" onClick={() => navigate('/chat')}>
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/message-plus-circle.svg`} alt="add" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Start new chat</span>
                    </div>
                  </button>
                  <button className="sidebar-section-item">
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                    </div>
                  </button>
                  <button className="sidebar-section-item">
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                    </div>
                  </button>
                  <button className="sidebar-section-item">
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                    </div>
                  </button>
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <button className="sidebar-archives-header" onClick={() => setArchivesExpanded(!archivesExpanded)}>
              <span className="sidebar-archives-title">Archives</span>
              <img
                src={`${BASE}/icons/chevron-down.svg`}
                alt="expand"
                className="sidebar-archives-icon"
                style={{ transform: archivesExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }}
              />
            </button>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-content" onClick={() => navigate('/profile')}>
            <div className="sidebar-user-avatar">
              <div style={{ width: 34, height: 34, background: 'linear-gradient(180deg, #B7A8F9, #FFD2D4)', borderRadius: '50%' }} />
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
    </div>
  );
}