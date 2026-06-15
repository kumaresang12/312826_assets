import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { path: '/dashboard', label: 'AI Starters', icon: 'stars-01.svg', isAIStarters: true },
    { path: '/dashboard', label: 'Dashboard', icon: 'home-05.svg' },
    { path: '/worklist', label: 'Worklist', icon: 'clipboard-check.svg' },
    { path: '/marketplace', label: 'Marketplace', icon: 'grid-01.svg' },
    { path: '/favorites', label: 'Favorites', icon: 'layers-three-02.svg' }
  ];

  const isActive = (path: string, label: string) => {
    if (label === 'AI Starters') return location.pathname === '/dashboard';
    if (label === 'Dashboard') return false;
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <div className="header-logo-group">
            <img src={`${BASE}/icons/group-2061-3.svg`} alt="Logo" style={{ width: '24px', height: '24px' }} />
            <span className="header-logo-text">
              <span className="header-logo-text-bold">RE</span>
              <span className="header-logo-text-light">INVENTION.AI</span>
            </span>
          </div>
        </div>
        <div className="header-actions">
          <button className="header-action-btn">
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" style={{ width: '20px', height: '20px' }} />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" style={{ width: '20px', height: '20px' }} />
          </button>
          <button className="header-action-btn" style={{ position: 'relative' }}>
            <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" style={{ width: '20px', height: '20px' }} />
            <img src={`${BASE}/icons/ellipse-1154.svg`} alt="" className="notification-badge-icon" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <nav className="sidebar-nav">
              {navItems.map((item, index) => (
                <button
                  key={`${item.path}-${item.label}`}
                  className="sidebar-nav-item"
                  onClick={() => navigate(item.path)}
                >
                  <div className={`sidebar-nav-icon ${item.isAIStarters ? 'ai-starters' : ''} ${isActive(item.path, item.label) ? 'active' : ''}`}>
                    <img src={`${BASE}/icons/${item.icon}`} alt={item.label} style={{ width: '22px', height: '22px' }} />
                  </div>
                  <span className={`sidebar-nav-text ${isActive(item.path, item.label) ? 'active' : ''}`}>
                    {item.label}
                  </span>
                </button>
              ))}
            </nav>
          </div>
        </div>
        <div className="sidebar-sections">
          <div className="sidebar-section-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header">
              <span className="sidebar-section-title">Projects</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="Toggle" className="sidebar-section-toggle" style={{ transform: 'rotate(180deg)' }} />
            </button>
            <div className="sidebar-section-items">
              <button className="sidebar-section-item" onClick={() => navigate('/projects/new')}>
                <div className="sidebar-section-item-content">
                  <img src={`${BASE}/icons/folder-plus.svg`} alt="Create" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Create Project</span>
                </div>
              </button>
              <button className="sidebar-section-item">
                <div className="sidebar-section-item-content">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="Project" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                </div>
              </button>
              <button className="sidebar-section-item">
                <div className="sidebar-section-item-content">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="Project" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                </div>
              </button>
              <button className="sidebar-section-item">
                <div className="sidebar-section-item-content">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="Project" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                </div>
              </button>
            </div>
          </div>
          <div className="sidebar-section-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header">
              <span className="sidebar-section-title">Recent Chats</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="Toggle" className="sidebar-section-toggle" style={{ transform: 'rotate(180deg)' }} />
            </button>
            <div className="sidebar-section-items">
              <button className="sidebar-section-item" onClick={() => navigate('/chats/new')}>
                <div className="sidebar-section-item-content">
                  <img src={`${BASE}/icons/message-plus-circle.svg`} alt="New" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Start new chat</span>
                </div>
              </button>
              <button className="sidebar-section-item">
                <div className="sidebar-section-item-content">
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                </div>
              </button>
              <button className="sidebar-section-item">
                <div className="sidebar-section-item-content">
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                </div>
              </button>
              <button className="sidebar-section-item">
                <div className="sidebar-section-item-content">
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                </div>
              </button>
            </div>
          </div>
          <div className="sidebar-section-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header">
              <span className="sidebar-section-title">Archives</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="Toggle" className="sidebar-section-toggle" style={{ transform: 'rotate(-90deg)' }} />
            </button>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-content">
            <div className="sidebar-user-avatar" style={{ position: 'relative' }}>
              <div style={{ width: '100%', height: '100%', background: 'linear-gradient(180deg, #B7A8F9 0%, #FFD2D4 100%)', borderRadius: '50%' }} />
              <span className="sidebar-user-status" />
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">Matthew Hogger</span>
              <span className="sidebar-user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content main-content-dashboard">
        {children}
        <footer className="footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}