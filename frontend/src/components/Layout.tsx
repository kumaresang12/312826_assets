import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/group-2061.svg`} alt="logo" className="logo-icon" />
          <span className="logo-text">
            <span className="re">RE</span>
            <span className="invention">INVENTION.AI</span>
          </span>
        </div>
        <div className="header-actions">
          <button type="button" aria-label="Search">
            <img src={`${BASE}/icons/svg-31.svg`} alt="search" />
          </button>
          <button type="button" aria-label="Theme">
            <img src={`${BASE}/icons/svg-32.svg`} alt="theme" />
          </button>
          <button type="button" aria-label="Notifications">
            <img src={`${BASE}/icons/svg-33.svg`} alt="notifications" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <button className="new-chat-btn" type="button">
              <div className="icon-circle">
                <img src={`${BASE}/icons/svg-45.svg`} alt="ai" />
              </div>
              <span>New Chat</span>
            </button>
          </div>
          <nav className="sidebar-nav">
            <button className="nav-item" type="button" onClick={() => navigate('/dashboard')}>
              <div className="icon-wrap">
                <img src={`${BASE}/icons/svg-34.svg`} alt="dashboard" />
              </div>
              <span>Dashboard</span>
            </button>
            <button className="nav-item" type="button" onClick={() => navigate('/worklist')}>
              <div className="icon-wrap">
                <img src={`${BASE}/icons/svg-35.svg`} alt="worklist" />
              </div>
              <span>Worklist</span>
            </button>
            <button className="nav-item" type="button" onClick={() => navigate('/marketplace')}>
              <div className="icon-wrap">
                <img src={`${BASE}/icons/svg-36.svg`} alt="marketplace" />
              </div>
              <span>Marketplace</span>
            </button>
            <button 
              className={`nav-item ${isActive('/projects') ? 'active' : ''}`} 
              type="button" 
              onClick={() => navigate('/projects')}
            >
              <div className="icon-wrap">
                <img src={`${BASE}/icons/svg-37.svg`} alt="projects" />
              </div>
              <span>Projects</span>
            </button>
            <button className="nav-item" type="button" onClick={() => navigate('/favorites')}>
              <div className="icon-wrap">
                <img src={`${BASE}/icons/svg-38.svg`} alt="favorites" />
              </div>
              <span>Favorites</span>
            </button>
          </nav>
          <div className="sidebar-section">
            <div className="section-header">
              <div className="section-header-left">
                <img src={`${BASE}/icons/svg-39.svg`} alt="projects" />
                <span>Projects</span>
              </div>
              <img src={`${BASE}/icons/svg-40.svg`} alt="expand" className="chevron" />
            </div>
            <div className="section-items">
              <button className="add-item-btn" type="button">
                <img src={`${BASE}/icons/svg-41.svg`} alt="add" />
                <span>Create Project</span>
              </button>
              <div className="section-item">
                <img src={`${BASE}/icons/svg-37.svg`} alt="project" className="item-icon" />
                <span className="item-text">Technology Reinv...</span>
                <img src={`${BASE}/icons/dots-vertical.svg`} alt="more" className="item-dots" />
              </div>
              <div className="section-item">
                <img src={`${BASE}/icons/svg-37.svg`} alt="project" className="item-icon" />
                <span className="item-text">Technology Reinventi...</span>
              </div>
              <div className="section-item">
                <img src={`${BASE}/icons/svg-37.svg`} alt="project" className="item-icon" />
                <span className="item-text">Technology Reinventi...</span>
              </div>
            </div>
          </div>
          <div className="sidebar-section">
            <div className="section-header">
              <div className="section-header-left">
                <img src={`${BASE}/icons/svg-46.svg`} alt="chats" />
                <span>Recent Chats</span>
              </div>
              <img src={`${BASE}/icons/svg-40.svg`} alt="expand" className="chevron" />
            </div>
            <div className="section-items">
              <button className="add-item-btn" type="button">
                <img src={`${BASE}/icons/svg-47.svg`} alt="add" />
                <span>Start new chat</span>
              </button>
              <div className="section-item">
                <img src={`${BASE}/icons/svg-37.svg`} alt="chat" className="item-icon" />
                <span className="item-text">Technology Reinven...</span>
                <img src={`${BASE}/icons/dots-vertical.svg`} alt="more" className="item-dots" />
              </div>
              <div className="section-item">
                <img src={`${BASE}/icons/svg-37.svg`} alt="chat" className="item-icon" />
                <span className="item-text">Technology Reinventi...</span>
              </div>
              <div className="section-item">
                <img src={`${BASE}/icons/svg-37.svg`} alt="chat" className="item-icon" />
                <span className="item-text">Technology Reinventi...</span>
              </div>
            </div>
          </div>
          <div className="sidebar-section">
            <div 
              className="section-header" 
              onClick={() => navigate('/projects/archived')}
              style={{ cursor: 'pointer' }}
            >
              <div className="section-header-left">
                <img src={`${BASE}/icons/svg-49.svg`} alt="archives" />
                <span>Archives</span>
              </div>
              <img src={`${BASE}/icons/svg-13.svg`} alt="go" className="chevron" />
            </div>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar">
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg, #59C0B7, #D6AD5C)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 14, fontWeight: 500 }}>
                MH
              </div>
            </div>
            <div className="user-info">
              <div className="user-name">Matthew Hogger</div>
              <div className="user-role">Solution Architect</div>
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