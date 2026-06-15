import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);

  const isActive = (path: string) => location.pathname === path;
  const isAIHome = location.pathname === '/ai-starters' || location.pathname === '/dashboard';

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <div className="header-logo-group">
            <img src={`${BASE}/icons/group-2061-3.svg`} alt="" className="header-logo-circle" style={{ width: 24, height: 24 }} />
            <span className="header-brand-text">
              <span className="header-brand-re">RE</span>
              <span className="header-brand-invention">INVENTION.AI</span>
            </span>
          </div>
        </div>
        <div className="header-actions">
          <button className="header-action-btn-circle">
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-action-btn-circle">
            <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-action-btn-circle">
            <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" style={{ width: 20, height: 20 }} />
            <span className="notification-badge-dot" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="sidebar-nav-section">
            <NavLink to="/ai-starters" className="sidebar-nav-item-new">
              <div className={`sidebar-nav-icon-new ${isActive('/ai-starters') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/stars-01.svg`} alt="AI Starters" style={{ width: 22, height: 22 }} />
              </div>
              <span className={`sidebar-nav-text-new ${isActive('/ai-starters') ? 'active' : ''}`}>AI Starters</span>
            </NavLink>
            <NavLink to="/dashboard" className="sidebar-nav-item-new">
              <div className="sidebar-nav-icon-plain">
                <img src={`${BASE}/icons/home-05.svg`} alt="Dashboard" style={{ width: 22, height: 22 }} />
              </div>
              <span className={`sidebar-nav-text-new ${isActive('/dashboard') ? 'active' : ''}`}>Dashboard</span>
            </NavLink>
            <NavLink to="/worklist" className="sidebar-nav-item-new">
              <div className="sidebar-nav-icon-plain">
                <img src={`${BASE}/icons/clipboard-check.svg`} alt="Worklist" style={{ width: 22, height: 22 }} />
              </div>
              <span className={`sidebar-nav-text-new ${isActive('/worklist') ? 'active' : ''}`}>Worklist</span>
            </NavLink>
            <NavLink to="/marketplace" className="sidebar-nav-item-new">
              <div className="sidebar-nav-icon-plain">
                <img src={`${BASE}/icons/grid-01.svg`} alt="Marketplace" style={{ width: 22, height: 22 }} />
              </div>
              <span className={`sidebar-nav-text-new ${isActive('/marketplace') ? 'active' : ''}`}>Marketplace</span>
            </NavLink>
            <NavLink to="/favorites" className="sidebar-nav-item-new">
              <div className="sidebar-nav-icon-plain">
                <img src={`${BASE}/icons/layers-three-02.svg`} alt="Favorites" style={{ width: 22, height: 22 }} />
              </div>
              <span className={`sidebar-nav-text-new ${isActive('/favorites') ? 'active' : ''}`}>Favorites</span>
            </NavLink>
          </div>
        </div>
        <div className="sidebar-section">
          <div className="sidebar-divider" />
          <button className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
            <span className="sidebar-section-title">Projects</span>
            <img src={`${BASE}/icons/chevron-down.svg`} alt="" className="sidebar-section-chevron" style={{ transform: projectsOpen ? 'rotate(0deg)' : 'rotate(180deg)' }} />
          </button>
          {projectsOpen && (
            <div className="sidebar-section-items">
              <button className="sidebar-section-item" onClick={() => navigate('/projects')}>
                <img src={`${BASE}/icons/folder-plus.svg`} alt="" className="sidebar-section-item-icon" />
                <span className="sidebar-section-item-text">Create Project</span>
              </button>
              <button className="sidebar-section-item">
                <img src={`${BASE}/icons/folder-check.svg`} alt="" className="sidebar-section-item-icon" />
                <span className="sidebar-section-item-text">Technology Reinvention ...</span>
              </button>
              <button className="sidebar-section-item">
                <img src={`${BASE}/icons/folder-check.svg`} alt="" className="sidebar-section-item-icon" />
                <span className="sidebar-section-item-text">Technology Reinvention ...</span>
              </button>
              <button className="sidebar-section-item">
                <img src={`${BASE}/icons/folder-check.svg`} alt="" className="sidebar-section-item-icon" />
                <span className="sidebar-section-item-text">Technology Reinvention ...</span>
              </button>
            </div>
          )}
          <div className="sidebar-divider" />
          <button className="sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)}>
            <span className="sidebar-section-title">Recent Chats</span>
            <img src={`${BASE}/icons/chevron-down.svg`} alt="" className="sidebar-section-chevron" style={{ transform: chatsOpen ? 'rotate(0deg)' : 'rotate(180deg)' }} />
          </button>
          {chatsOpen && (
            <div className="sidebar-section-items">
              <button className="sidebar-section-item">
                <img src={`${BASE}/icons/message-plus-circle.svg`} alt="" className="sidebar-section-item-icon" />
                <span className="sidebar-section-item-text">Start new chat</span>
              </button>
              <button className="sidebar-section-item">
                <img src={`${BASE}/icons/message-circle-01.svg`} alt="" className="sidebar-section-item-icon" />
                <span className="sidebar-section-item-text">Technology Reinvention ...</span>
              </button>
              <button className="sidebar-section-item">
                <img src={`${BASE}/icons/message-circle-01.svg`} alt="" className="sidebar-section-item-icon" />
                <span className="sidebar-section-item-text">Technology Reinvention ...</span>
              </button>
              <button className="sidebar-section-item">
                <img src={`${BASE}/icons/message-circle-01.svg`} alt="" className="sidebar-section-item-icon" />
                <span className="sidebar-section-item-text">Technology Reinvention ...</span>
              </button>
            </div>
          )}
          <div className="sidebar-divider" />
          <button className="sidebar-section-header">
            <span className="sidebar-section-title">Archives</span>
            <img src={`${BASE}/icons/chevron-down.svg`} alt="" className="sidebar-section-chevron" style={{ transform: 'rotate(-90deg)' }} />
          </button>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-content">
            <div className="sidebar-user-avatar">
              <div className="sidebar-avatar-gradient" />
              <span className="sidebar-user-status" />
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