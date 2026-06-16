import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="12" fill="white" stroke="url(#logo-gradient)" strokeWidth="3"/>
              <circle cx="12" cy="12" r="5" fill="white" stroke="url(#logo-gradient)" strokeWidth="4"/>
              <defs>
                <linearGradient id="logo-gradient" x1="0" y1="0" x2="24" y2="24">
                  <stop offset="0%" stopColor="#46AFB8"/>
                  <stop offset="100%" stopColor="#D9A439"/>
                </linearGradient>
              </defs>
            </svg>
          </div>
          <span className="sidebar-logo-text">
            <span>RE</span><span>INVENTION.AI</span>
          </span>
        </div>

        <nav className="sidebar-nav">
          <NavLink to="/" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon-wrapper">
              <img src={`${BASE}/icons/stars-01.svg`} alt="AI Starters" className="nav-icon" style={{ width: '22px', height: '22px' }} />
            </span>
            AI Starters
          </NavLink>
          <NavLink to="/" className="sidebar-nav-item">
            <span className="nav-icon-wrapper">
              <img src={`${BASE}/icons/home-05.svg`} alt="Dashboard" className="nav-icon" style={{ width: '22px', height: '22px' }} />
            </span>
            Dashboard
          </NavLink>
          <NavLink to="/worklist" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon-wrapper">
              <img src={`${BASE}/icons/clipboard-check.svg`} alt="Worklist" className="nav-icon" style={{ width: '22px', height: '22px' }} />
            </span>
            Worklist
          </NavLink>
          <NavLink to="/marketplace" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon-wrapper">
              <img src={`${BASE}/icons/grid-01.svg`} alt="Marketplace" className="nav-icon" style={{ width: '22px', height: '22px' }} />
            </span>
            Marketplace
          </NavLink>
          <NavLink to="/favorites" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon-wrapper">
              <img src={`${BASE}/icons/layers-three-02.svg`} alt="Favorites" className="nav-icon" style={{ width: '22px', height: '22px' }} />
            </span>
            Favorites
          </NavLink>
        </nav>

        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <span className="sidebar-section-title">Projects</span>
            <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" className="sidebar-section-chevron" style={{ width: '16px', height: '16px', transform: 'rotate(180deg)' }} />
          </div>
          <div className="sidebar-section-items">
            <div className="sidebar-section-item" onClick={() => navigate('/projects')}>
              <img src={`${BASE}/icons/folder-plus.svg`} alt="create" className="sidebar-section-item-icon" style={{ width: '14px', height: '14px' }} />
              <span className="sidebar-section-item-text">Create Project</span>
            </div>
            <div className="sidebar-section-item">
              <img src={`${BASE}/icons/folder-check.svg`} alt="project" className="sidebar-section-item-icon" style={{ width: '14px', height: '14px' }} />
              <span className="sidebar-section-item-text">Technology Reinvention ...</span>
            </div>
            <div className="sidebar-section-item">
              <img src={`${BASE}/icons/folder-check.svg`} alt="project" className="sidebar-section-item-icon" style={{ width: '14px', height: '14px' }} />
              <span className="sidebar-section-item-text">Technology Reinvention ...</span>
            </div>
            <div className="sidebar-section-item">
              <img src={`${BASE}/icons/folder-check.svg`} alt="project" className="sidebar-section-item-icon" style={{ width: '14px', height: '14px' }} />
              <span className="sidebar-section-item-text">Technology Reinvention ...</span>
            </div>
          </div>
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <span className="sidebar-section-title">Recent Chats</span>
            <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" className="sidebar-section-chevron" style={{ width: '16px', height: '16px', transform: 'rotate(180deg)' }} />
          </div>
          <div className="sidebar-section-items">
            <div className="sidebar-section-item">
              <img src={`${BASE}/icons/message-plus-circle.svg`} alt="new chat" className="sidebar-section-item-icon" style={{ width: '14px', height: '14px' }} />
              <span className="sidebar-section-item-text">Start new chat</span>
            </div>
            <div className="sidebar-section-item">
              <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" className="sidebar-section-item-icon" style={{ width: '14px', height: '14px' }} />
              <span className="sidebar-section-item-text">Technology Reinvention ...</span>
            </div>
            <div className="sidebar-section-item">
              <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" className="sidebar-section-item-icon" style={{ width: '14px', height: '14px' }} />
              <span className="sidebar-section-item-text">Technology Reinvention ...</span>
            </div>
            <div className="sidebar-section-item">
              <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" className="sidebar-section-item-icon" style={{ width: '14px', height: '14px' }} />
              <span className="sidebar-section-item-text">Technology Reinvention ...</span>
            </div>
          </div>
        </div>

        <div className="sidebar-section" style={{ borderTop: '1px solid var(--color-success)' }}>
          <div className="sidebar-section-header">
            <span className="sidebar-section-title">Archives</span>
            <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" className="sidebar-section-chevron" style={{ width: '16px', height: '16px', transform: 'rotate(-90deg)' }} />
          </div>
        </div>

        <div className="sidebar-user">
          <div className="sidebar-user-avatar">
            <div className="sidebar-user-status"></div>
          </div>
          <div className="sidebar-user-info">
            <span className="sidebar-user-name">Matthew Hogger</span>
            <span className="sidebar-user-role">Solution Architect</span>
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div></div>
          <div className="topbar-actions">
            <button className="topbar-action-btn">
              <img src={`${BASE}/icons/search-lg.svg`} alt="Search" className="topbar-action-icon" style={{ width: '20px', height: '20px' }} />
            </button>
            <button className="topbar-action-btn">
              <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" className="topbar-action-icon" style={{ width: '20px', height: '20px' }} />
            </button>
            <button className="topbar-action-btn">
              <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" className="topbar-action-icon" style={{ width: '20px', height: '20px' }} />
              <span className="notification-dot"></span>
            </button>
          </div>
        </header>
        <main className="page-content">
          {children}
        </main>
      </div>
    </div>
  );
}