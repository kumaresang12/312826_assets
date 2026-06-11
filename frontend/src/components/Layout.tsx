import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { BASE } from '../api-client';
export default function Layout() {
  const location = useLocation();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <div className="header-logo-icon">
            <img src={`${BASE}/icons/group-2061-3.svg`} alt="logo" style={{ width: 24, height: 24 }} />
            <span className="header-logo-text">
              <span>RE</span><span>INVENTION.AI</span>
            </span>
          </div>
        </div>
        <div className="header-actions">
          <button className="header-action-btn">
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/moon-01.svg`} alt="theme" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" style={{ width: 20, height: 20 }} />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <nav className="sidebar-nav">
            <NavLink to="/ai-starters" className="nav-item">
              <div className={`nav-icon ${isActive('/ai-starters') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/stars-01.svg`} alt="ai-starters" style={{ width: 22, height: 22 }} />
              </div>
              <span className={`nav-text ${isActive('/ai-starters') ? 'active' : ''}`}>AI Starters</span>
            </NavLink>
            <NavLink to="/dashboard" className="nav-item">
              <div className={`nav-icon ${isActive('/dashboard') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/home-05.svg`} alt="dashboard" style={{ width: 22, height: 22 }} />
              </div>
              <span className={`nav-text ${isActive('/dashboard') ? 'active' : ''}`}>Dashboard</span>
            </NavLink>
            <NavLink to="/worklist" className="nav-item">
              <div className={`nav-icon ${isActive('/worklist') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/clipboard-check.svg`} alt="worklist" style={{ width: 22, height: 22 }} />
              </div>
              <span className={`nav-text ${isActive('/worklist') ? 'active' : ''}`}>Worklist</span>
            </NavLink>
            <NavLink to="/marketplace" className="nav-item">
              <div className={`nav-icon ${isActive('/marketplace') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/grid-01.svg`} alt="marketplace" style={{ width: 22, height: 22 }} />
              </div>
              <span className={`nav-text ${isActive('/marketplace') ? 'active' : ''}`}>Marketplace</span>
            </NavLink>
            <NavLink to="/favorites" className="nav-item">
              <div className={`nav-icon ${isActive('/favorites') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/layers-three-02.svg`} alt="favorites" style={{ width: 22, height: 22 }} />
              </div>
              <span className={`nav-text ${isActive('/favorites') ? 'active' : ''}`}>Favorites</span>
            </NavLink>
          </nav>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span className="section-title">Projects</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" className="section-chevron" style={{ transform: projectsOpen ? 'rotate(180deg)' : 'rotate(0deg)' }} />
            </button>
            {projectsOpen && (
              <div className="section-list">
                <button className="section-item">
                  <img src={`${BASE}/icons/folder-plus.svg`} alt="add" className="section-item-icon" />
                  <span className="section-item-text">Create Project</span>
                </button>
                <button className="section-item">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="project" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="section-item">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="project" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="section-item">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="project" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinvention ...</span>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span className="section-title">Recent Chats</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" className="section-chevron" style={{ transform: chatsOpen ? 'rotate(0deg)' : 'rotate(180deg)' }} />
            </button>
            {chatsOpen && (
              <div className="section-list">
                <button className="section-item">
                  <img src={`${BASE}/icons/message-plus-circle.svg`} alt="add" className="section-item-icon" />
                  <span className="section-item-text">Start new chat</span>
                </button>
                <button className="section-item">
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="section-item">
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="section-item">
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinvention ...</span>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header">
              <span className="section-title">Archives</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" className="section-chevron" style={{ transform: 'rotate(-90deg)' }} />
            </button>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar-container">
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
        <div className="page-content">
          <Outlet />
        </div>
        <footer className="footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}