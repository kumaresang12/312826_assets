import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BASE, create_chat } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivesOpen, setArchivesOpen] = useState(false);
  const [creatingChat, setCreatingChat] = useState(false);

  const isActive = (path: string) => location.pathname === path || (path === '/home' && location.pathname === '/dashboard');

  const handleNewChat = async () => {
    setCreatingChat(true);
    try {
      const chat = await create_chat({});
      navigate(`/chats/${chat.id}`);
    } catch {
      // handle error silently
    } finally {
      setCreatingChat(false);
    }
  };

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
          <button className="header-action-btn" type="button">
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" />
          </button>
          <button className="header-action-btn" type="button">
            <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" />
          </button>
          <button className="header-action-btn notification-btn" type="button">
            <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <nav className="sidebar-nav">
            <button className="nav-item" onClick={() => navigate('/home')}>
              <div className={`nav-icon-wrapper ${isActive('/home') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/stars-01.svg`} alt="" style={{ filter: isActive('/home') ? 'brightness(0) invert(1)' : 'none' }} />
              </div>
              <span className={`nav-text ${isActive('/home') ? 'active' : ''}`}>AI Starters</span>
            </button>
            <button className="nav-item" onClick={() => navigate('/dashboard')}>
              <div className="nav-icon-wrapper">
                <img src={`${BASE}/icons/home-05.svg`} alt="" />
              </div>
              <span className="nav-text">Dashboard</span>
            </button>
            <button className="nav-item" onClick={() => navigate('/worklist')}>
              <div className={`nav-icon-wrapper ${isActive('/worklist') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/clipboard-check.svg`} alt="" />
              </div>
              <span className={`nav-text ${isActive('/worklist') ? 'active' : ''}`}>Worklist</span>
            </button>
            <button className="nav-item" onClick={() => navigate('/marketplace')}>
              <div className={`nav-icon-wrapper ${isActive('/marketplace') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/grid-01.svg`} alt="" />
              </div>
              <span className={`nav-text ${isActive('/marketplace') ? 'active' : ''}`}>Marketplace</span>
            </button>
            <button className="nav-item" onClick={() => navigate('/favorites')}>
              <div className={`nav-icon-wrapper ${isActive('/favorites') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/layers-three-02.svg`} alt="" />
              </div>
              <span className={`nav-text ${isActive('/favorites') ? 'active' : ''}`}>Favorites</span>
            </button>
          </nav>
        </div>
        <div className="sidebar-sections">
          <div className="sidebar-section-divider"><hr /></div>
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span className="section-header-text">Projects</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ transform: projectsOpen ? 'rotate(180deg)' : 'rotate(0deg)', width: 16, height: 16 }} />
            </button>
            {projectsOpen && (
              <div className="section-items">
                <button className="section-item" onClick={() => navigate('/projects')}>
                  <img src={`${BASE}/icons/folder-plus.svg`} alt="" className="section-item-icon" />
                  <span className="section-item-text">Create Project</span>
                </button>
                <button className="section-item">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="section-item">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="section-item">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinvention ...</span>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-section-divider"><hr /></div>
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span className="section-header-text">Recent Chats</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ transform: chatsOpen ? 'rotate(180deg)' : 'rotate(0deg)', width: 16, height: 16 }} />
            </button>
            {chatsOpen && (
              <div className="section-items">
                <button className="section-item" onClick={handleNewChat} disabled={creatingChat}>
                  <img src={`${BASE}/icons/message-plus-circle.svg`} alt="" className="section-item-icon" />
                  <span className="section-item-text">Start new chat</span>
                </button>
                <button className="section-item" onClick={() => navigate('/chats')}>
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="section-item" onClick={() => navigate('/chats')}>
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="section-item" onClick={() => navigate('/chats')}>
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinvention ...</span>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-section-divider"><hr /></div>
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setArchivesOpen(!archivesOpen)}>
              <span className="section-header-text">Archives</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ transform: archivesOpen ? 'rotate(0deg)' : 'rotate(-90deg)', width: 16, height: 16 }} />
            </button>
          </div>
        </div>
        <div className="sidebar-user">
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
      </main>
    </div>
  );
}