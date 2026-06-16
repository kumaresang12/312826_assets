import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-layout">
      <div className="background-effects">
        <div className="bg-ellipse bg-ellipse-1" />
        <div className="bg-ellipse bg-ellipse-2" />
        <div className="bg-ellipse bg-ellipse-3" />
        <div className="bg-ellipse bg-ellipse-4" />
        <div className="bg-ellipse bg-ellipse-5" />
      </div>
      <header className="topbar">
        <div className="logo-container">
          <div className="logo-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="11" fill="white" stroke="url(#logo-gradient)" strokeWidth="3"/>
              <circle cx="12" cy="12" r="5" fill="white" stroke="url(#logo-gradient)" strokeWidth="4"/>
              <defs>
                <linearGradient id="logo-gradient" x1="0" y1="0" x2="24" y2="24">
                  <stop stopColor="#46AFB8"/>
                  <stop offset="1" stopColor="#D9A439"/>
                </linearGradient>
              </defs>
            </svg>
          </div>
          <span className="logo-text">
            <span className="logo-text-bold">RE</span>
            <span className="logo-text-light">INVENTION.AI</span>
          </span>
        </div>
        <div className="topbar-actions">
          <button className="topbar-btn" aria-label="Search">
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" style={{ width: 20, height: 20 }} />
          </button>
          <button className="topbar-btn" aria-label="Toggle theme">
            <img src={`${BASE}/icons/moon-01.svg`} alt="theme" style={{ width: 20, height: 20 }} />
          </button>
          <button className="topbar-btn" aria-label="Notifications">
            <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" style={{ width: 20, height: 20 }} />
            <span className="notification-dot" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-content">
          <div className="nav-section">
            <div className="nav-icons">
              <button className="ai-starter-btn" onClick={() => navigate('/')}>
                <img src={`${BASE}/icons/stars-01.svg`} alt="AI Starters" style={{ width: 22, height: 22 }} />
              </button>
              <div className="nav-menu">
                <div className={`nav-item ${isActive('/') ? 'nav-item-active' : ''}`} onClick={() => navigate('/')}>
                  <img src={`${BASE}/icons/home-05.svg`} alt="Dashboard" style={{ width: 22, height: 22 }} />
                </div>
                <div className={`nav-item ${isActive('/worklist') ? 'nav-item-active' : ''}`} onClick={() => navigate('/worklist')}>
                  <img src={`${BASE}/icons/clipboard-check.svg`} alt="Worklist" style={{ width: 22, height: 22 }} />
                </div>
                <div className={`nav-item ${isActive('/marketplace') ? 'nav-item-active' : ''}`} onClick={() => navigate('/marketplace')}>
                  <img src={`${BASE}/icons/grid-01.svg`} alt="Marketplace" style={{ width: 22, height: 22 }} />
                </div>
                <div className={`nav-item ${isActive('/favorites') ? 'nav-item-active' : ''}`} onClick={() => navigate('/favorites')}>
                  <img src={`${BASE}/icons/layers-three-02.svg`} alt="Favorites" style={{ width: 22, height: 22 }} />
                </div>
              </div>
            </div>
            <div className="nav-labels">
              <span className={`nav-label ${isActive('/') ? 'nav-item-active' : ''}`} style={{ marginTop: 51, cursor: 'pointer' }} onClick={() => navigate('/')}>AI Starters</span>
              <span className={`nav-label`} style={{ cursor: 'pointer' }} onClick={() => navigate('/')}>Dashboard</span>
              <span className={`nav-label`} style={{ cursor: 'pointer' }} onClick={() => navigate('/worklist')}>Worklist</span>
              <span className={`nav-label`} style={{ cursor: 'pointer' }} onClick={() => navigate('/marketplace')}>Marketplace</span>
              <span className={`nav-label`} style={{ cursor: 'pointer' }} onClick={() => navigate('/favorites')}>Favorites</span>
            </div>
          </div>
          <div className="section-divider" />
          <div className="section-header">
            <span className="section-title">Projects</span>
            <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" style={{ width: 16, height: 16, transform: 'rotate(180deg)' }} />
          </div>
          <div className="section-list">
            <div className="section-list-item" onClick={() => navigate('/projects')}>
              <img src={`${BASE}/icons/folder-plus.svg`} alt="create" style={{ width: 14, height: 14 }} />
              <span className="section-list-text">Create Project</span>
            </div>
            <div className="section-list-item">
              <img src={`${BASE}/icons/folder-check.svg`} alt="project" style={{ width: 14, height: 14 }} />
              <span className="section-list-text">Technology Reinvention ...</span>
            </div>
            <div className="section-list-item">
              <img src={`${BASE}/icons/folder-check.svg`} alt="project" style={{ width: 14, height: 14 }} />
              <span className="section-list-text">Technology Reinvention ...</span>
            </div>
            <div className="section-list-item">
              <img src={`${BASE}/icons/folder-check.svg`} alt="project" style={{ width: 14, height: 14 }} />
              <span className="section-list-text">Technology Reinvention ...</span>
            </div>
          </div>
          <div className="section-divider" />
          <div className="section-header">
            <span className="section-title">Recent Chats</span>
            <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" style={{ width: 16, height: 16, transform: 'rotate(180deg)' }} />
          </div>
          <div className="section-list">
            <div className="section-list-item">
              <img src={`${BASE}/icons/message-plus-circle.svg`} alt="new chat" style={{ width: 14, height: 14 }} />
              <span className="section-list-text">Start new chat</span>
            </div>
            <div className="section-list-item">
              <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" style={{ width: 14, height: 14 }} />
              <span className="section-list-text">Technology Reinvention ...</span>
            </div>
            <div className="section-list-item">
              <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" style={{ width: 14, height: 14 }} />
              <span className="section-list-text">Technology Reinvention ...</span>
            </div>
            <div className="section-list-item">
              <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" style={{ width: 14, height: 14 }} />
              <span className="section-list-text">Technology Reinvention ...</span>
            </div>
          </div>
          <div className="section-divider" />
          <div className="section-header">
            <span className="section-title">Archives</span>
            <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" style={{ width: 16, height: 16, transform: 'rotate(-90deg)' }} />
          </div>
          <div className="user-profile">
            <div className="user-avatar">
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
      <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
    </div>
  );
};

export default Layout;