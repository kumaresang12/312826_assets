import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE } from '../api-client';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <div className="header-logo-icon">
            <img src={`${BASE}/icons/group-2061-3.svg`} alt="Logo" style={{ width: 24, height: 24 }} />
          </div>
          <span className="header-logo-text">
            <span className="header-logo-text-bold">RE</span>
            <span className="header-logo-text-light">INVENTION.AI</span>
          </span>
        </div>
        <div className="header-actions">
          <button className="header-action-btn">
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" style={{ width: 20, height: 20 }} />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <nav className="sidebar-nav">
              <div className="sidebar-nav-item" onClick={() => navigate('/dashboard')}>
                <div className={`sidebar-nav-icon ${isActive('/dashboard') ? 'active' : ''}`}>
                  <img src={`${BASE}/icons/stars-01.svg`} alt="AI Starters" style={{ width: 22, height: 22 }} />
                </div>
                <span className={`sidebar-nav-text ${isActive('/dashboard') ? 'active' : ''}`}>AI Starters</span>
              </div>
              <div className="sidebar-nav-item" onClick={() => navigate('/dashboard')}>
                <div className="sidebar-nav-icon">
                  <img src={`${BASE}/icons/home-05.svg`} alt="Dashboard" style={{ width: 22, height: 22 }} />
                </div>
                <span className="sidebar-nav-text">Dashboard</span>
              </div>
              <div className="sidebar-nav-item" onClick={() => navigate('/worklist')}>
                <div className="sidebar-nav-icon">
                  <img src={`${BASE}/icons/clipboard-check.svg`} alt="Worklist" style={{ width: 22, height: 22 }} />
                </div>
                <span className="sidebar-nav-text">Worklist</span>
              </div>
              <div className="sidebar-nav-item" onClick={() => navigate('/marketplace')}>
                <div className="sidebar-nav-icon">
                  <img src={`${BASE}/icons/grid-01.svg`} alt="Marketplace" style={{ width: 22, height: 22 }} />
                </div>
                <span className="sidebar-nav-text">Marketplace</span>
              </div>
              <div className="sidebar-nav-item" onClick={() => navigate('/favorites')}>
                <div className="sidebar-nav-icon">
                  <img src={`${BASE}/icons/layers-three-02.svg`} alt="Favorites" style={{ width: 22, height: 22 }} />
                </div>
                <span className="sidebar-nav-text">Favorites</span>
              </div>
            </nav>
          </div>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header">
              <span className="sidebar-section-title">Projects</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="Toggle" className="sidebar-section-toggle" style={{ width: 16, height: 16, transform: 'rotate(180deg)' }} />
            </div>
            <div className="sidebar-section-list">
              <div className="sidebar-section-item" onClick={() => navigate('/projects')}>
                <div className="sidebar-section-item-btn">
                  <img src={`${BASE}/icons/folder-plus.svg`} alt="Add" className="sidebar-section-item-icon" style={{ width: 14, height: 14 }} />
                  <span className="sidebar-section-item-text">Create Project</span>
                </div>
              </div>
              <div className="sidebar-section-item">
                <div className="sidebar-section-item-btn">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="Project" className="sidebar-section-item-icon" style={{ width: 14, height: 14 }} />
                  <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                </div>
              </div>
              <div className="sidebar-section-item">
                <div className="sidebar-section-item-btn">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="Project" className="sidebar-section-item-icon" style={{ width: 14, height: 14 }} />
                  <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                </div>
              </div>
              <div className="sidebar-section-item">
                <div className="sidebar-section-item-btn">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="Project" className="sidebar-section-item-icon" style={{ width: 14, height: 14 }} />
                  <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                </div>
              </div>
            </div>
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header">
              <span className="sidebar-section-title">Recent Chats</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="Toggle" className="sidebar-section-toggle" style={{ width: 16, height: 16, transform: 'rotate(180deg)' }} />
            </div>
            <div className="sidebar-section-list">
              <div className="sidebar-section-item" onClick={() => navigate('/chats')}>
                <div className="sidebar-section-item-btn">
                  <img src={`${BASE}/icons/message-plus-circle.svg`} alt="Add" className="sidebar-section-item-icon" style={{ width: 14, height: 14 }} />
                  <span className="sidebar-section-item-text">Start new chat</span>
                </div>
              </div>
              <div className="sidebar-section-item">
                <div className="sidebar-section-item-btn">
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" className="sidebar-section-item-icon" style={{ width: 14, height: 14 }} />
                  <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                </div>
              </div>
              <div className="sidebar-section-item">
                <div className="sidebar-section-item-btn">
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" className="sidebar-section-item-icon" style={{ width: 14, height: 14 }} />
                  <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                </div>
              </div>
              <div className="sidebar-section-item">
                <div className="sidebar-section-item-btn">
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" className="sidebar-section-item-icon" style={{ width: 14, height: 14 }} />
                  <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                </div>
              </div>
            </div>
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header">
              <span className="sidebar-section-title">Archives</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="Toggle" className="sidebar-section-toggle" style={{ width: 16, height: 16 }} />
            </div>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">
              <div className="sidebar-user-avatar-img" />
              <div className="sidebar-user-avatar-status" />
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">Matthew Hogger</span>
              <span className="sidebar-user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="page-container">
          {children}
        </div>
      </main>
    </div>
  );
}