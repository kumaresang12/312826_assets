import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE, create_chat } from '../api-client';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivesOpen, setArchivesOpen] = useState(false);
  const handleNewChat = async () => {
    try {
      const chat = await create_chat({});
      navigate(`/chat/${chat.id}`);
    } catch (e) {
      console.error(e);
    }
  };
  const isActive = (path: string) => location.pathname === path;
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/group-2061-3.svg`} alt="logo" className="header-logo-icon" />
          <span className="header-logo-text">
            <span className="header-logo-text-bold">RE</span>
            <span className="header-logo-text-light">INVENTION.AI</span>
          </span>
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
        <div>
          <div className="sidebar-top">
            <nav className="sidebar-nav">
              <button className="nav-item" onClick={() => navigate('/ai-starters')}>
                <div className={`nav-item-icon ${isActive('/ai-starters') ? 'active' : ''}`}>
                  <img src={`${BASE}/icons/stars-01.svg`} alt="ai-starters" style={{ width: 22, height: 22 }} />
                </div>
                <span className={`nav-item-text ${isActive('/ai-starters') ? 'active' : ''}`}>AI Starters</span>
              </button>
              <button className="nav-item" onClick={() => navigate('/dashboard')}>
                <div className={`nav-item-icon ${isActive('/dashboard') ? 'active' : ''}`}>
                  <img src={`${BASE}/icons/home-05.svg`} alt="dashboard" style={{ width: 22, height: 22 }} />
                </div>
                <span className={`nav-item-text ${isActive('/dashboard') ? 'active' : ''}`}>Dashboard</span>
              </button>
              <button className="nav-item" onClick={() => navigate('/worklist')}>
                <div className={`nav-item-icon ${isActive('/worklist') ? 'active' : ''}`}>
                  <img src={`${BASE}/icons/clipboard-check.svg`} alt="worklist" style={{ width: 22, height: 22 }} />
                </div>
                <span className={`nav-item-text ${isActive('/worklist') ? 'active' : ''}`}>Worklist</span>
              </button>
              <button className="nav-item" onClick={() => navigate('/marketplace')}>
                <div className={`nav-item-icon ${isActive('/marketplace') ? 'active' : ''}`}>
                  <img src={`${BASE}/icons/grid-01.svg`} alt="marketplace" style={{ width: 22, height: 22 }} />
                </div>
                <span className={`nav-item-text ${isActive('/marketplace') ? 'active' : ''}`}>Marketplace</span>
              </button>
              <button className="nav-item" onClick={() => navigate('/favorites')}>
                <div className={`nav-item-icon ${isActive('/favorites') ? 'active' : ''}`}>
                  <img src={`${BASE}/icons/layers-three-02.svg`} alt="favorites" style={{ width: 22, height: 22 }} />
                </div>
                <span className={`nav-item-text ${isActive('/favorites') ? 'active' : ''}`}>Favorites</span>
              </button>
            </nav>
          </div>
        </div>
        <div className="sidebar-sections">
          <div className="sidebar-sections-inner">
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
                <span className="sidebar-section-title">Projects</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" className="sidebar-section-icon" style={{ transform: projectsOpen ? 'rotate(180deg)' : 'rotate(0deg)' }} />
              </button>
              {projectsOpen && (
                <div className="sidebar-section-list">
                  <button className="sidebar-list-item" onClick={() => navigate('/projects')}>
                    <img src={`${BASE}/icons/folder-plus.svg`} alt="add" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Create Project</span>
                  </button>
                  <button className="sidebar-list-item">
                    <img src={`${BASE}/icons/folder-check.svg`} alt="project" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                  </button>
                  <button className="sidebar-list-item">
                    <img src={`${BASE}/icons/folder-check.svg`} alt="project" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                  </button>
                  <button className="sidebar-list-item">
                    <img src={`${BASE}/icons/folder-check.svg`} alt="project" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                  </button>
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)}>
                <span className="sidebar-section-title">Recent Chats</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" className="sidebar-section-icon" style={{ transform: chatsOpen ? 'rotate(0deg)' : 'rotate(180deg)' }} />
              </button>
              {chatsOpen && (
                <div className="sidebar-section-list">
                  <button className="sidebar-list-item" onClick={handleNewChat}>
                    <img src={`${BASE}/icons/message-plus-circle.svg`} alt="add" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Start new chat</span>
                  </button>
                  <button className="sidebar-list-item">
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                  </button>
                  <button className="sidebar-list-item">
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                  </button>
                  <button className="sidebar-list-item">
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                  </button>
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setArchivesOpen(!archivesOpen)}>
                <span className="sidebar-section-title">Archives</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" className="sidebar-section-icon" style={{ transform: archivesOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-content">
            <div className="sidebar-user-avatar">
              <div className="sidebar-user-avatar-img" />
              <span className="sidebar-user-status" />
            </div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">Matthew Hogger</div>
              <div className="sidebar-user-role">Solution Architect</div>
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