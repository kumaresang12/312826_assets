import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const navigate = useNavigate();

  const handleNewChat = async () => {
    navigate('/');
  };

  return (
    <div className="app-container">
      <header className="topbar">
        <div className="topbar-logo">
          <img src={`${BASE}/icons/group-2061.svg`} alt="Logo" className="logo-icon" />
          <span className="logo-text">
            <span>RE</span>
            <span>INVENTION.AI</span>
          </span>
        </div>
        <div className="topbar-actions">
          <button className="topbar-btn" title="Search">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <circle cx="9" cy="9" r="6" stroke="#808283" strokeWidth="1.5" />
              <path d="M14 14L17 17" stroke="#808283" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
          <button className="topbar-btn" title="Toggle theme">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M10 2C6.13 2 3 5.13 3 9C3 12.87 6.13 16 10 16C12.76 16 15.12 14.38 16.24 12C14.5 13.24 12.34 14 10 14C6.13 14 3 10.87 3 7C3 4.66 3.76 2.5 5 0.76C2.62 1.88 1 4.24 1 7C1 11.97 5.03 16 10 16C14.97 16 19 11.97 19 7C19 4.24 17.38 1.88 15 0.76C16.24 2.5 17 4.66 17 7C17 10.87 13.87 14 10 14" stroke="#808283" strokeWidth="1" />
            </svg>
          </button>
          <button className="topbar-btn" title="Notifications">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M10 2C7.24 2 5 4.24 5 7V11L3 13V14H17V13L15 11V7C15 4.24 12.76 2 10 2ZM10 18C11.1 18 12 17.1 12 16H8C8 17.1 8.9 18 10 18Z" stroke="#808283" strokeWidth="1" />
            </svg>
            <span className="notification-badge"></span>
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="sidebar-new-chat">
            <button className="new-chat-button" onClick={handleNewChat}>
              <div className="new-chat-icon">
                <div className="new-chat-icon-inner"></div>
              </div>
              <span className="new-chat-text">New Chat</span>
            </button>
          </div>
          <nav className="sidebar-nav">
            <NavLink to="/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <div className="nav-item-icon">
                <img src={`${BASE}/icons/svg.svg`} alt="Dashboard" />
              </div>
              <span className="nav-item-text">Dashboard</span>
            </NavLink>
            <NavLink to="/worklist" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <div className="nav-item-icon">
                <img src={`${BASE}/icons/svg-1.svg`} alt="Worklist" />
              </div>
              <span className="nav-item-text">Worklist</span>
            </NavLink>
            <NavLink to="/marketplace" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <div className="nav-item-icon">
                <img src={`${BASE}/icons/svg-2.svg`} alt="Marketplace" />
              </div>
              <span className="nav-item-text">Marketplace</span>
            </NavLink>
            <NavLink to="/projects" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <div className="nav-item-icon">
                <img src={`${BASE}/icons/svg-3.svg`} alt="Projects" />
              </div>
              <span className="nav-item-text">Projects</span>
            </NavLink>
            <NavLink to="/favorites" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <div className="nav-item-icon">
                <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                  <path d="M6 3H16C16.55 3 17 3.45 17 4V19L11 16L5 19V4C5 3.45 5.45 3 6 3Z" stroke="#75787A" strokeWidth="1" />
                </svg>
              </div>
              <span className="nav-item-text">Favorites</span>
            </NavLink>
          </nav>
        </div>
        <div className="sidebar-sections">
          <div className="sidebar-sections-inner">
            <div className="sidebar-divider">
              <div className="sidebar-divider-line"></div>
            </div>
            <div className="sidebar-section">
              <button className="section-header">
                <span className="section-header-text">Projects</span>
                <img src={`${BASE}/icons/svg-4.svg`} alt="Expand" className="section-header-icon" />
              </button>
              <div className="section-list">
                <button className="section-item" onClick={() => navigate('/projects')}>
                  <img src={`${BASE}/icons/svg-5.svg`} alt="Create" className="section-item-icon" />
                  <span className="section-item-text">Create Project</span>
                </button>
                <button className="section-item">
                  <img src={`${BASE}/icons/svg-6.svg`} alt="Project" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinv…</span>
                  <img src={`${BASE}/icons/svg-7.svg`} alt="Expand" className="section-item-chevron" />
                </button>
                <button className="section-item">
                  <img src={`${BASE}/icons/svg-6.svg`} alt="Project" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinventi…</span>
                </button>
                <button className="section-item">
                  <img src={`${BASE}/icons/svg-6.svg`} alt="Project" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinventi…</span>
                </button>
              </div>
            </div>
            <div className="sidebar-divider">
              <div className="sidebar-divider-line"></div>
            </div>
            <div className="sidebar-section">
              <button className="section-header">
                <span className="section-header-text">Recent Chats</span>
                <img src={`${BASE}/icons/svg-4.svg`} alt="Expand" className="section-header-icon" />
              </button>
              <div className="section-list">
                <button className="section-item" onClick={handleNewChat}>
                  <img src={`${BASE}/icons/svg-11.svg`} alt="New chat" className="section-item-icon" />
                  <span className="section-item-text">Start new chat</span>
                </button>
                <button className="section-item">
                  <img src={`${BASE}/icons/svg-12.svg`} alt="Chat" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinventi…</span>
                </button>
                <button className="section-item">
                  <img src={`${BASE}/icons/svg-12.svg`} alt="Chat" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinventi…</span>
                </button>
                <button className="section-item">
                  <img src={`${BASE}/icons/svg-12.svg`} alt="Chat" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinventi…</span>
                </button>
              </div>
            </div>
            <div className="sidebar-divider">
              <div className="sidebar-divider-line"></div>
            </div>
            <div className="sidebar-section">
              <button className="section-header">
                <span className="section-header-text">Archives</span>
                <img src={`${BASE}/icons/svg-15.svg`} alt="Expand" className="section-header-icon" />
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="user-profile">
            <div className="user-avatar-wrapper">
              <div className="user-avatar">
                <div style={{ width: '100%', height: '100%', background: 'var(--color-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: 500, color: 'var(--color-surface)' }}>MH</div>
              </div>
              <div className="user-status"></div>
            </div>
            <div className="user-info">
              <span className="user-name">Matthew Hogger</span>
              <span className="user-title">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
};

export default Layout;