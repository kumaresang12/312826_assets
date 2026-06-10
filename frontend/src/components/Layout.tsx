import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { create_chat } from '../api-client';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivesOpen, setArchivesOpen] = useState(false);
  const isActive = (path: string) => location.pathname === path;
  const handleNewChat = async () => {
    try {
      const chat = await create_chat({ title: 'New Chat' });
      navigate(`/chat/${chat.id}`);
    } catch (e) { console.error(e); }
  };
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <div className="header-logo-icon">
            <img src="/icons/group-2061-3.svg" alt="logo" style={{ width: 24, height: 24 }} />
          </div>
          <div className="header-logo-text">
            <span className="bold">RE</span><span className="light">INVENTION.AI</span>
          </div>
        </div>
        <div className="header-actions">
          <button className="header-btn">
            <img src="/icons/search-lg.svg" alt="search" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-btn">
            <img src="/icons/moon-01.svg" alt="theme" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-btn">
            <img src="/icons/bell-01.svg" alt="notifications" style={{ width: 20, height: 20 }} />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <nav className="sidebar-nav">
              <button className="nav-item" onClick={() => navigate('/dashboard')}>
                <div className={`nav-item-icon ${isActive('/dashboard') ? 'active' : ''}`}>
                  <img src="/icons/stars-01.svg" alt="ai starters" style={{ width: 22, height: 22 }} />
                </div>
                <span className={`nav-item-text ${isActive('/dashboard') ? 'active' : ''}`}>AI Starters</span>
              </button>
              <button className="nav-item" onClick={() => navigate('/dashboard')}>
                <div className="nav-item-icon">
                  <img src="/icons/home-05.svg" alt="dashboard" style={{ width: 22, height: 22 }} />
                </div>
                <span className="nav-item-text">Dashboard</span>
              </button>
              <button className="nav-item" onClick={() => navigate('/worklist')}>
                <div className={`nav-item-icon ${isActive('/worklist') ? 'active' : ''}`}>
                  <img src="/icons/clipboard-check.svg" alt="worklist" style={{ width: 22, height: 22 }} />
                </div>
                <span className={`nav-item-text ${isActive('/worklist') ? 'active' : ''}`}>Worklist</span>
              </button>
              <button className="nav-item" onClick={() => navigate('/marketplace')}>
                <div className={`nav-item-icon ${isActive('/marketplace') ? 'active' : ''}`}>
                  <img src="/icons/grid-01.svg" alt="marketplace" style={{ width: 22, height: 22 }} />
                </div>
                <span className={`nav-item-text ${isActive('/marketplace') ? 'active' : ''}`}>Marketplace</span>
              </button>
              <button className="nav-item" onClick={() => navigate('/favorites')}>
                <div className={`nav-item-icon ${isActive('/favorites') ? 'active' : ''}`}>
                  <img src="/icons/layers-three-02.svg" alt="favorites" style={{ width: 22, height: 22 }} />
                </div>
                <span className={`nav-item-text ${isActive('/favorites') ? 'active' : ''}`}>Favorites</span>
              </button>
            </nav>
          </div>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span className="sidebar-section-title">Projects</span>
              <img src="/icons/chevron-down.svg" alt="toggle" className="sidebar-section-toggle" style={{ transform: projectsOpen ? 'rotate(180deg)' : 'rotate(0deg)' }} />
            </button>
            {projectsOpen && (
              <div className="sidebar-section-list">
                <button className="sidebar-list-item" onClick={() => navigate('/projects')}>
                  <div className="sidebar-list-item-inner">
                    <img src="/icons/folder-plus.svg" alt="add" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Create Project</span>
                  </div>
                </button>
                <button className="sidebar-list-item">
                  <div className="sidebar-list-item-inner">
                    <img src="/icons/folder-check.svg" alt="project" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                  </div>
                </button>
                <button className="sidebar-list-item">
                  <div className="sidebar-list-item-inner">
                    <img src="/icons/folder-check.svg" alt="project" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                  </div>
                </button>
                <button className="sidebar-list-item">
                  <div className="sidebar-list-item-inner">
                    <img src="/icons/folder-check.svg" alt="project" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                  </div>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span className="sidebar-section-title">Recent Chats</span>
              <img src="/icons/chevron-down.svg" alt="toggle" className="sidebar-section-toggle" style={{ transform: chatsOpen ? 'rotate(0deg)' : 'rotate(180deg)' }} />
            </button>
            {chatsOpen && (
              <div className="sidebar-section-list">
                <button className="sidebar-list-item" onClick={handleNewChat}>
                  <div className="sidebar-list-item-inner">
                    <img src="/icons/message-plus-circle.svg" alt="add" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Start new chat</span>
                  </div>
                </button>
                <button className="sidebar-list-item">
                  <div className="sidebar-list-item-inner">
                    <img src="/icons/message-circle-01.svg" alt="chat" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                  </div>
                </button>
                <button className="sidebar-list-item">
                  <div className="sidebar-list-item-inner">
                    <img src="/icons/message-circle-01.svg" alt="chat" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                  </div>
                </button>
                <button className="sidebar-list-item">
                  <div className="sidebar-list-item-inner">
                    <img src="/icons/message-circle-01.svg" alt="chat" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                  </div>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setArchivesOpen(!archivesOpen)}>
              <span className="sidebar-section-title">Archives</span>
              <img src="/icons/chevron-down.svg" alt="toggle" className="sidebar-section-toggle" style={{ transform: archivesOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </button>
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