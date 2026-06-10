import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { create_chat } from '../api-client';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const isActive = (path: string) => location.pathname === path;
  const handleNewChat = async () => {
    try {
      const chat = await create_chat({ title: 'New Chat' });
      navigate(`/chats/${chat.id}`);
    } catch (e) { console.error(e); }
  };
  return (
    <div className="app-layout">
      <div className="app-bg">
        <div className="app-bg-ellipse app-bg-ellipse-1" />
        <div className="app-bg-ellipse app-bg-ellipse-2" />
        <div className="app-bg-ellipse app-bg-ellipse-3" />
        <div className="app-bg-ellipse app-bg-ellipse-4" />
        <div className="app-bg-ellipse app-bg-ellipse-5" />
        <div className="app-bg-ellipse app-bg-ellipse-6" />
      </div>
      <header className="header">
        <div className="header-logo">
          <img src={`${import.meta.env.BASE_URL}icons/group-2061-3.svg`} alt="logo" className="header-logo-icon" />
          <span className="header-logo-text"><span>RE</span><span>INVENTION.AI</span></span>
        </div>
        <div className="header-actions">
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${import.meta.env.BASE_URL}icons/search-lg.svg`} alt="search" />
          </button>
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${import.meta.env.BASE_URL}icons/moon-01.svg`} alt="theme" />
          </button>
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${import.meta.env.BASE_URL}icons/bell-01.svg`} alt="notifications" />
            <img src={`${import.meta.env.BASE_URL}icons/ellipse-1154.svg`} alt="badge" className="notification-badge" style={{ width: 7, height: 7 }} />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="sidebar-nav-main">
            <div className="sidebar-nav-row" onClick={() => navigate('/')}>
              <div className={`sidebar-nav-icon ${isActive('/') ? 'active' : ''}`}>
                <img src={`${import.meta.env.BASE_URL}icons/stars-01.svg`} alt="AI Starters" />
              </div>
              <span className={`sidebar-nav-text ${isActive('/') ? '' : 'muted'}`}>AI Starters</span>
            </div>
            <div className="sidebar-menus">
              <div className="sidebar-menu-item" onClick={() => navigate('/')}>
                <img src={`${import.meta.env.BASE_URL}icons/home-05.svg`} alt="Dashboard" />
                <span className="sidebar-menu-item-text">Dashboard</span>
              </div>
              <div className="sidebar-menu-item" onClick={() => navigate('/worklist')}>
                <img src={`${import.meta.env.BASE_URL}icons/clipboard-check.svg`} alt="Worklist" />
                <span className="sidebar-menu-item-text">Worklist</span>
              </div>
              <div className="sidebar-menu-item" onClick={() => navigate('/marketplace')}>
                <img src={`${import.meta.env.BASE_URL}icons/grid-01.svg`} alt="Marketplace" />
                <span className="sidebar-menu-item-text">Marketplace</span>
              </div>
              <div className="sidebar-menu-item" onClick={() => navigate('/favorites')}>
                <img src={`${import.meta.env.BASE_URL}icons/layers-three-02.svg`} alt="Favorites" />
                <span className="sidebar-menu-item-text">Favorites</span>
              </div>
            </div>
          </div>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span className="sidebar-section-title">Projects</span>
              <img src={`${import.meta.env.BASE_URL}icons/chevron-down.svg`} alt="expand" className="sidebar-section-chevron" style={{ transform: projectsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </div>
            {projectsExpanded && (
              <div className="sidebar-section-list">
                <div className="sidebar-list-item" onClick={() => {}}>
                  <img src={`${import.meta.env.BASE_URL}icons/folder-plus.svg`} alt="add" />
                  <span className="sidebar-list-item-text">Create Project</span>
                </div>
                <div className="sidebar-list-item" onClick={() => navigate('/projects/1')}>
                  <img src={`${import.meta.env.BASE_URL}icons/folder-check.svg`} alt="project" />
                  <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                </div>
                <div className="sidebar-list-item" onClick={() => navigate('/projects/2')}>
                  <img src={`${import.meta.env.BASE_URL}icons/folder-check.svg`} alt="project" />
                  <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                </div>
                <div className="sidebar-list-item" onClick={() => navigate('/projects/3')}>
                  <img src={`${import.meta.env.BASE_URL}icons/folder-check.svg`} alt="project" />
                  <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                </div>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span className="sidebar-section-title">Recent Chats</span>
              <img src={`${import.meta.env.BASE_URL}icons/chevron-down.svg`} alt="expand" className="sidebar-section-chevron" style={{ transform: chatsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </div>
            {chatsExpanded && (
              <div className="sidebar-section-list">
                <div className="sidebar-list-item" onClick={handleNewChat}>
                  <img src={`${import.meta.env.BASE_URL}icons/message-plus-circle.svg`} alt="add" />
                  <span className="sidebar-list-item-text">Start new chat</span>
                </div>
                <div className="sidebar-list-item" onClick={() => navigate('/chats/1')}>
                  <img src={`${import.meta.env.BASE_URL}icons/message-circle-01.svg`} alt="chat" />
                  <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                </div>
                <div className="sidebar-list-item" onClick={() => navigate('/chats/2')}>
                  <img src={`${import.meta.env.BASE_URL}icons/message-circle-01.svg`} alt="chat" />
                  <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                </div>
                <div className="sidebar-list-item" onClick={() => navigate('/chats/3')}>
                  <img src={`${import.meta.env.BASE_URL}icons/message-circle-01.svg`} alt="chat" />
                  <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                </div>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => navigate('/chats?archived=true')}>
              <span className="sidebar-section-title">Archives</span>
              <img src={`${import.meta.env.BASE_URL}icons/chevron-down.svg`} alt="expand" className="sidebar-section-chevron" style={{ transform: 'rotate(-90deg)' }} />
            </div>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-user" onClick={() => {}}>
            <div className="sidebar-avatar">
              <div className="sidebar-avatar-img" />
              <span className="sidebar-avatar-status" />
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">Matthew Hogger</span>
              <span className="sidebar-user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="main-inner">
          {children}
        </div>
        <footer className="footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}