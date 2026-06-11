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
          <div className="header-logo-icon">
            <img src={`${BASE}/icons/group-2061-3.svg`} alt="logo" style={{ width: 24, height: 24 }} />
          </div>
          <span className="header-logo-text">
            <span className="re">RE</span>
            <span className="invention">INVENTION.AI</span>
          </span>
        </div>
        <div className="header-actions">
          <button className="header-btn">
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" />
          </button>
          <button className="header-btn">
            <img src={`${BASE}/icons/moon-01.svg`} alt="theme" />
          </button>
          <button className="header-btn">
            <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" />
            <span className="notification-dot" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <nav className="sidebar-nav">
              <button className={`nav-item ${isActive('/ai-starters') || isActive('/dashboard') ? 'active' : ''}`} onClick={() => navigate('/ai-starters')}>
                <div className="icon-container">
                  <img src={`${BASE}/icons/stars-01.svg`} alt="ai-starters" style={{ width: 22, height: 22 }} />
                </div>
                <span>AI Starters</span>
              </button>
              <button className={`nav-item`} onClick={() => navigate('/dashboard')}>
                <div className="icon-container">
                  <img src={`${BASE}/icons/home-05.svg`} alt="dashboard" style={{ width: 22, height: 22 }} />
                </div>
                <span>Dashboard</span>
              </button>
              <button className={`nav-item ${isActive('/worklist') ? 'active' : ''}`} onClick={() => navigate('/worklist')}>
                <div className="icon-container">
                  <img src={`${BASE}/icons/clipboard-check.svg`} alt="worklist" style={{ width: 22, height: 22 }} />
                </div>
                <span>Worklist</span>
              </button>
              <button className={`nav-item ${isActive('/marketplace') ? 'active' : ''}`} onClick={() => navigate('/marketplace')}>
                <div className="icon-container">
                  <img src={`${BASE}/icons/grid-01.svg`} alt="marketplace" style={{ width: 22, height: 22 }} />
                </div>
                <span>Marketplace</span>
              </button>
              <button className={`nav-item ${isActive('/projects') ? 'active' : ''}`} onClick={() => navigate('/projects')}>
                <div className="icon-container">
                  <img src={`${BASE}/icons/layers-three-02.svg`} alt="projects" style={{ width: 22, height: 22 }} />
                </div>
                <span>Favorites</span>
              </button>
            </nav>
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header">
              <span>Projects</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" style={{ width: 16, height: 16, transform: 'rotate(180deg)' }} />
            </button>
            <div className="section-list">
              <button className="section-item" onClick={() => navigate('/projects')}>
                <img src={`${BASE}/icons/folder-plus.svg`} alt="add" />
                <span>Create Project</span>
              </button>
              <button className="section-item">
                <img src={`${BASE}/icons/folder-check.svg`} alt="project" />
                <span>Technology Reinvention ...</span>
              </button>
              <button className="section-item">
                <img src={`${BASE}/icons/folder-check.svg`} alt="project" />
                <span>Technology Reinvention ...</span>
              </button>
              <button className="section-item">
                <img src={`${BASE}/icons/folder-check.svg`} alt="project" />
                <span>Technology Reinvention ...</span>
              </button>
            </div>
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header">
              <span>Recent Chats</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" style={{ width: 16, height: 16, transform: 'rotate(180deg)' }} />
            </button>
            <div className="section-list">
              <button className="section-item">
                <img src={`${BASE}/icons/message-plus-circle.svg`} alt="add" />
                <span>Start new chat</span>
              </button>
              <button className="section-item">
                <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" />
                <span>Technology Reinvention ...</span>
              </button>
              <button className="section-item">
                <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" />
                <span>Technology Reinvention ...</span>
              </button>
              <button className="section-item">
                <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" />
                <span>Technology Reinvention ...</span>
              </button>
            </div>
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header">
              <span>Archives</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" style={{ width: 16, height: 16, transform: 'rotate(-90deg)' }} />
            </button>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar">
              <div className="avatar-bg" />
              <span className="status-dot" />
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
        <footer className="footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}