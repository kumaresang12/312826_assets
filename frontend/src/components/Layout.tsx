import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [projectsOpen, setProjectsOpen] = React.useState(true);
  const [chatsOpen, setChatsOpen] = React.useState(true);
  const [archivesOpen, setArchivesOpen] = React.useState(false);

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/group-2061-3.svg`} alt="logo" className="header-logo-icon" />
          <span className="header-logo-text">
            <span>RE</span><span>INVENTION.AI</span>
          </span>
        </div>
        <div className="header-actions">
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" />
          </button>
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/moon-01.svg`} alt="theme" />
          </button>
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <NavLink to="/dashboard" className="sidebar-menu-item" style={{ marginBottom: 16 }}>
            <div className={`sidebar-nav-icon-wrapper${isActive('/dashboard') ? ' active' : ''}`}>
              <img src={`${BASE}/icons/stars-01.svg`} alt="AI Starters" style={{ filter: isActive('/dashboard') ? 'brightness(0) invert(1)' : 'none' }} />
            </div>
            <span className={`sidebar-menu-text${isActive('/dashboard') ? ' active' : ''}`}>AI Starters</span>
          </NavLink>
          <div className="sidebar-menus">
            <NavLink to="/dashboard" className="sidebar-menu-item">
              <img src={`${BASE}/icons/home-05.svg`} alt="Dashboard" />
              <span className="sidebar-menu-text">Dashboard</span>
            </NavLink>
            <NavLink to="/worklist" className="sidebar-menu-item">
              <img src={`${BASE}/icons/clipboard-check.svg`} alt="Worklist" />
              <span className="sidebar-menu-text">Worklist</span>
            </NavLink>
            <NavLink to="/marketplace" className="sidebar-menu-item">
              <img src={`${BASE}/icons/grid-01.svg`} alt="Marketplace" />
              <span className="sidebar-menu-text">Marketplace</span>
            </NavLink>
            <NavLink to="/favorites" className="sidebar-menu-item">
              <img src={`${BASE}/icons/layers-three-02.svg`} alt="Favorites" />
              <span className="sidebar-menu-text">Favorites</span>
            </NavLink>
          </div>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span className="sidebar-section-title">Projects</span>
              <img 
                src={`${BASE}/icons/chevron-down.svg`} 
                alt="expand" 
                className="sidebar-section-chevron" 
                style={{ transform: projectsOpen ? 'rotate(180deg)' : 'rotate(0deg)' }} 
              />
            </button>
            {projectsOpen && (
              <div className="sidebar-section-list">
                <button className="sidebar-section-item" onClick={() => navigate('/projects')}>
                  <img src={`${BASE}/icons/folder-plus.svg`} alt="create" />
                  <span className="sidebar-section-item-text">Create Project</span>
                </button>
                <button className="sidebar-section-item">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="project" />
                  <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="sidebar-section-item">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="project" />
                  <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="sidebar-section-item">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="project" />
                  <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span className="sidebar-section-title">Recent Chats</span>
              <img 
                src={`${BASE}/icons/chevron-down.svg`} 
                alt="expand" 
                className="sidebar-section-chevron" 
                style={{ transform: chatsOpen ? 'rotate(0deg)' : 'rotate(180deg)' }} 
              />
            </button>
            {chatsOpen && (
              <div className="sidebar-section-list">
                <button className="sidebar-section-item" onClick={() => navigate('/chat')}>
                  <img src={`${BASE}/icons/message-plus-circle.svg`} alt="new" />
                  <span className="sidebar-section-item-text">Start new chat</span>
                </button>
                <button className="sidebar-section-item">
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" />
                  <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="sidebar-section-item">
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" />
                  <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="sidebar-section-item">
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" />
                  <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setArchivesOpen(!archivesOpen)}>
              <span className="sidebar-section-title">Archives</span>
              <img 
                src={`${BASE}/icons/chevron-down.svg`} 
                alt="expand" 
                className="sidebar-section-chevron" 
                style={{ transform: archivesOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} 
              />
            </button>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-user" onClick={() => {}}>
            <div className="sidebar-user-avatar">
              <img src={`${BASE}/icons/ellipse-1154.svg`} alt="avatar" style={{ background: 'linear-gradient(180deg, #B7A8F9 0%, #FFD2D4 100%)' }} />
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