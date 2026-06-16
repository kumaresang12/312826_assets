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
    <div className="app-wrapper">
      <header className="header">
        <div className="header-logo">
          <div className="header-logo-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="11" stroke="url(#logo-gradient)" strokeWidth="3" fill="white"/>
              <circle cx="12" cy="12" r="5" stroke="url(#logo-gradient)" strokeWidth="4" fill="white"/>
              <defs>
                <linearGradient id="logo-gradient" x1="0" y1="0" x2="24" y2="24">
                  <stop stopColor="#46AFB8"/>
                  <stop offset="1" stopColor="#D9A439"/>
                </linearGradient>
              </defs>
            </svg>
          </div>
          <span className="header-logo-text">
            <span className="header-logo-text-re">RE</span>
            <span className="header-logo-text-rest">INVENTION.AI</span>
          </span>
        </div>
        <div className="header-actions">
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" />
          </button>
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" />
          </button>
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <nav className="sidebar-nav">
            <button className="sidebar-nav-item" onClick={() => navigate('/ai-starters')}>
              <div className={`sidebar-nav-icon ${isActive('/ai-starters') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/stars-01.svg`} alt="AI Starters" style={{ width: 22, height: 22 }} />
              </div>
              <span className={`sidebar-nav-text ${isActive('/ai-starters') ? 'active' : ''}`}>AI Starters</span>
            </button>
            <button className="sidebar-nav-item" onClick={() => navigate('/dashboard')}>
              <div className={`sidebar-nav-icon ${isActive('/dashboard') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/home-05.svg`} alt="Dashboard" style={{ width: 22, height: 22 }} />
              </div>
              <span className={`sidebar-nav-text ${isActive('/dashboard') ? 'active' : ''}`}>Dashboard</span>
            </button>
            <button className="sidebar-nav-item" onClick={() => navigate('/worklist')}>
              <div className={`sidebar-nav-icon ${isActive('/worklist') || isActive('/worklist/grouped') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/clipboard-check.svg`} alt="Worklist" style={{ width: 22, height: 22 }} />
              </div>
              <span className={`sidebar-nav-text ${isActive('/worklist') || isActive('/worklist/grouped') ? 'active' : ''}`}>Worklist</span>
            </button>
            <button className="sidebar-nav-item" onClick={() => navigate('/marketplace')}>
              <div className={`sidebar-nav-icon ${isActive('/marketplace') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/grid-01.svg`} alt="Marketplace" style={{ width: 22, height: 22 }} />
              </div>
              <span className={`sidebar-nav-text ${isActive('/marketplace') ? 'active' : ''}`}>Marketplace</span>
            </button>
            <button className="sidebar-nav-item" onClick={() => navigate('/favorites')}>
              <div className={`sidebar-nav-icon ${isActive('/favorites') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/layers-three-02.svg`} alt="Favorites" style={{ width: 22, height: 22 }} />
              </div>
              <span className={`sidebar-nav-text ${isActive('/favorites') ? 'active' : ''}`}>Favorites</span>
            </button>
          </nav>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-middle-content">
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="sidebar-section-header">
                <span className="sidebar-section-title">Projects</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="Toggle" className="sidebar-section-chevron" style={{ transform: 'rotate(180deg)' }} />
              </button>
              <div className="sidebar-section-list">
                <button className="sidebar-section-item" onClick={() => navigate('/projects')}>
                  <img src={`${BASE}/icons/folder-plus.svg`} alt="Add" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Create Project</span>
                </button>
                <button className="sidebar-section-item" onClick={() => navigate('/projects')}>
                  <img src={`${BASE}/icons/folder-check.svg`} alt="Project" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="sidebar-section-item" onClick={() => navigate('/projects')}>
                  <img src={`${BASE}/icons/folder-check.svg`} alt="Project" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="sidebar-section-item" onClick={() => navigate('/projects')}>
                  <img src={`${BASE}/icons/folder-check.svg`} alt="Project" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                </button>
              </div>
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="sidebar-section-header">
                <span className="sidebar-section-title">Recent Chats</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="Toggle" className="sidebar-section-chevron" style={{ transform: 'rotate(180deg)' }} />
              </button>
              <div className="sidebar-section-list">
                <button className="sidebar-section-item" onClick={() => navigate('/chat')}>
                  <img src={`${BASE}/icons/message-plus-circle.svg`} alt="Add" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Start new chat</span>
                </button>
                <button className="sidebar-section-item" onClick={() => navigate('/chat')}>
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="sidebar-section-item" onClick={() => navigate('/chat')}>
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="sidebar-section-item" onClick={() => navigate('/chat')}>
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                </button>
              </div>
            </div>
            <div className="sidebar-divider" />
            <button className="sidebar-archives-header">
              <span className="sidebar-archives-title">Archives</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="Expand" className="sidebar-archives-chevron" style={{ transform: 'rotate(-90deg)' }} />
            </button>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">
              <div className="sidebar-user-avatar-img" />
              <span className="sidebar-user-avatar-status" />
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