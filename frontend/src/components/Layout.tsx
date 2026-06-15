import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivesOpen, setArchivesOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  const isAIStarters = location.pathname === '/ai-starters' || location.pathname === '/';

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo" onClick={() => navigate('/ai-starters')} style={{ cursor: 'pointer' }}>
          <img src={`${BASE}/icons/group-2061-3.svg`} alt="Logo" style={{ width: '24px', height: '24px' }} />
          <span className="header-logo-text-reinvention">
            <span className="logo-re">RE</span>
            <span className="logo-invention">INVENTION.AI</span>
          </span>
        </div>
        <div className="header-actions">
          <button className="header-action-btn" onClick={() => navigate('/marketplace')}>
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" style={{ width: '20px', height: '20px' }} />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" style={{ width: '20px', height: '20px' }} />
          </button>
          <button className="header-action-btn notification-btn">
            <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" style={{ width: '20px', height: '20px' }} />
            <img src={`${BASE}/icons/ellipse-1154.svg`} alt="" className="notification-dot" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="sidebar-nav">
            <button className={`nav-item ${isAIStarters ? 'active' : ''}`} onClick={() => navigate('/ai-starters')}>
              <div className={`nav-item-icon ${isAIStarters ? 'active' : ''}`}>
                <img src={`${BASE}/icons/stars-01.svg`} alt="" style={{ width: '22px', height: '22px' }} />
              </div>
              <span>AI Starters</span>
            </button>
            <button className={`nav-item ${isActive('/dashboard') ? 'active' : ''}`} onClick={() => navigate('/dashboard')}>
              <div className={`nav-item-icon ${isActive('/dashboard') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/home-05.svg`} alt="" style={{ width: '22px', height: '22px' }} />
              </div>
              <span>Dashboard</span>
            </button>
            <button className={`nav-item ${isActive('/worklist') ? 'active' : ''}`} onClick={() => navigate('/worklist')}>
              <div className={`nav-item-icon ${isActive('/worklist') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/clipboard-check.svg`} alt="" style={{ width: '22px', height: '22px' }} />
              </div>
              <span>Worklist</span>
            </button>
            <button className={`nav-item ${isActive('/marketplace') ? 'active' : ''}`} onClick={() => navigate('/marketplace')}>
              <div className={`nav-item-icon ${isActive('/marketplace') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/grid-01.svg`} alt="" style={{ width: '22px', height: '22px' }} />
              </div>
              <span>Marketplace</span>
            </button>
            <button className={`nav-item ${isActive('/favorites') ? 'active' : ''}`} onClick={() => navigate('/favorites')}>
              <div className={`nav-item-icon ${isActive('/favorites') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/layers-three-02.svg`} alt="" style={{ width: '22px', height: '22px' }} />
              </div>
              <span>Favorites</span>
            </button>
          </div>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span>Projects</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: '16px', height: '16px', transform: projectsOpen ? 'rotate(180deg)' : 'rotate(0deg)' }} />
            </button>
            {projectsOpen && (
              <div className="sidebar-section-list">
                <button className="sidebar-section-item" onClick={() => navigate('/projects')}>
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/folder-plus.svg`} alt="" style={{ width: '14px', height: '14px' }} />
                    <span>Create Project</span>
                  </div>
                </button>
                <button className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/folder-check.svg`} alt="" style={{ width: '14px', height: '14px' }} />
                    <span>Technology Reinvention ...</span>
                  </div>
                </button>
                <button className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/folder-check.svg`} alt="" style={{ width: '14px', height: '14px' }} />
                    <span>Technology Reinvention ...</span>
                  </div>
                </button>
                <button className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/folder-check.svg`} alt="" style={{ width: '14px', height: '14px' }} />
                    <span>Technology Reinvention ...</span>
                  </div>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span>Recent Chats</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: '16px', height: '16px', transform: chatsOpen ? 'rotate(180deg)' : 'rotate(0deg)' }} />
            </button>
            {chatsOpen && (
              <div className="sidebar-section-list">
                <button className="sidebar-section-item" onClick={() => navigate('/chat')}>
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/message-plus-circle.svg`} alt="" style={{ width: '14px', height: '14px' }} />
                    <span>Start new chat</span>
                  </div>
                </button>
                <button className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="" style={{ width: '14px', height: '14px' }} />
                    <span>Technology Reinvention ...</span>
                  </div>
                </button>
                <button className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="" style={{ width: '14px', height: '14px' }} />
                    <span>Technology Reinvention ...</span>
                  </div>
                </button>
                <button className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="" style={{ width: '14px', height: '14px' }} />
                    <span>Technology Reinvention ...</span>
                  </div>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setArchivesOpen(!archivesOpen)}>
              <span>Archives</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: '16px', height: '16px', transform: archivesOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </button>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar-container">
              <div className="user-avatar">
                <div style={{ width: '34px', height: '34px', background: 'linear-gradient(180deg, #B7A8F9 0%, #FFD2D4 100%)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '14px', fontWeight: 500 }}>MH</div>
              </div>
              <span className="user-status"></span>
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