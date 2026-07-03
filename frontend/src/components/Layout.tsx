import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const location = useLocation();
  const [projectsExpanded, setProjectsExpanded] = React.useState(true);
  const [chatsExpanded, setChatsExpanded] = React.useState(true);

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/vector-14.svg`} alt="logo" className="header-logo-icon" />
          <img src={`${BASE}/icons/vector-251.svg`} alt="divider" className="header-logo-divider" />
          <div className="header-logo-group">
            <img src={`${BASE}/icons/group-2061.svg`} alt="circle" className="header-logo-circle" />
            <div className="header-logo-text">
              <img src={`${BASE}/icons/vector-13.svg`} alt="R" />
              <img src={`${BASE}/icons/vector-12.svg`} alt="E" />
              <img src={`${BASE}/icons/vector.svg`} alt="I" />
              <img src={`${BASE}/icons/vector-10.svg`} alt="N" />
              <img src={`${BASE}/icons/vector-9.svg`} alt="V" />
              <img src={`${BASE}/icons/vector-8.svg`} alt="E" />
              <img src={`${BASE}/icons/vector-7.svg`} alt="N" />
              <img src={`${BASE}/icons/vector-6.svg`} alt="T" />
              <img src={`${BASE}/icons/vector.svg`} alt="I" />
              <img src={`${BASE}/icons/vector-4.svg`} alt="O" />
              <img src={`${BASE}/icons/vector-3.svg`} alt="N" />
              <img src={`${BASE}/icons/vector-2.svg`} alt="." />
              <img src={`${BASE}/icons/vector-1.svg`} alt="A" />
              <img src={`${BASE}/icons/vector.svg`} alt="I" />
            </div>
          </div>
        </div>
        <div className="header-actions">
          <div className="header-action-btn">
            <img src={`${BASE}/icons/svg-31.svg`} alt="search" />
          </div>
          <div className="header-action-btn">
            <img src={`${BASE}/icons/svg-32.svg`} alt="settings" />
          </div>
          <div className="header-action-btn">
            <img src={`${BASE}/icons/svg-33.svg`} alt="notifications" />
            <span className="header-notification-badge" />
          </div>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <div className="sidebar-new-chat">
              <div className="sidebar-new-chat-icon">
                <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--color-bg)' }} />
              </div>
              <span className="sidebar-new-chat-text">New Chat</span>
            </div>
          </div>
          <nav className="sidebar-nav">
            <NavLink to="/dashboard" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
              <div className="sidebar-nav-icon">
                <img src={`${BASE}/icons/svg-34.svg`} alt="dashboard" />
              </div>
              <span className="sidebar-nav-text">Dashboard</span>
            </NavLink>
            <NavLink to="/worklist" className={({ isActive }) => `sidebar-nav-item ${isActive || location.pathname === '/worklist' ? 'active' : ''}`}>
              <div className="sidebar-nav-icon">
                <img src={`${BASE}/icons/svg-35.svg`} alt="worklist" />
              </div>
              <span className="sidebar-nav-text">Worklist</span>
            </NavLink>
            <NavLink to="/marketplace" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
              <div className="sidebar-nav-icon">
                <img src={`${BASE}/icons/svg-36.svg`} alt="marketplace" />
              </div>
              <span className="sidebar-nav-text">Marketplace</span>
            </NavLink>
            <NavLink to="/projects" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
              <div className="sidebar-nav-icon">
                <img src={`${BASE}/icons/svg-37.svg`} alt="projects" />
              </div>
              <span className="sidebar-nav-text">Projects</span>
            </NavLink>
            <NavLink to="/favorites" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
              <div className="sidebar-nav-icon">
                <img src={`${BASE}/icons/svg-38.svg`} alt="favorites" />
              </div>
              <span className="sidebar-nav-text">Favorites</span>
            </NavLink>
          </nav>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span className="sidebar-section-title">Projects</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="expand" className="sidebar-section-chevron" style={{ transform: projectsExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }} />
            </div>
            {projectsExpanded && (
              <div className="sidebar-section-list">
                <div className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-40.svg`} alt="create" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Create Project</span>
                  </div>
                </div>
                <div className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-41.svg`} alt="project" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Rein…</span>
                  </div>
                  <img src={`${BASE}/icons/svg-42.svg`} alt="chevron" style={{ width: 14, height: 14 }} />
                </div>
                <div className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-44.svg`} alt="project" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </div>
                <div className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-46.svg`} alt="project" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span className="sidebar-section-title">Recent Chats</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="expand" className="sidebar-section-chevron" style={{ transform: chatsExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }} />
            </div>
            {chatsExpanded && (
              <div className="sidebar-section-list">
                <div className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-49.svg`} alt="new chat" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Start new chat</span>
                  </div>
                </div>
                <div className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-50.svg`} alt="chat" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </div>
                <div className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-52.svg`} alt="chat" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </div>
                <div className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-54.svg`} alt="chat" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header">
              <span className="sidebar-section-title">Archives</span>
              <img src={`${BASE}/icons/svg-56.svg`} alt="expand" className="sidebar-section-chevron" />
            </div>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-avatar">
            <div className="sidebar-user-avatar-img" />
            <span className="sidebar-user-status" />
          </div>
          <div className="sidebar-user-info">
            <span className="sidebar-user-name">Matthew Hogger</span>
            <span className="sidebar-user-role">Solution Architect</span>
          </div>
        </div>
      </aside>
      <main className="main-content">
        {children}
      </main>
      <div className="fab-button">
        <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'rgba(255,255,255,0.3)' }} />
      </div>
    </div>
  );
};

export default Layout;