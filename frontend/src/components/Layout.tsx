import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const [projectsOpen, setProjectsOpen] = React.useState(true);
  const [chatsOpen, setChatsOpen] = React.useState(true);

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/vector-14.svg`} alt="Logo" className="header-logo-icon" />
          <img src={`${BASE}/icons/vector-251.svg`} alt="" className="header-logo-divider" />
          <img src={`${BASE}/icons/group-2061.svg`} alt="" className="header-logo-group" />
          <div className="header-logo-text">
            <img src={`${BASE}/icons/vector-13.svg`} alt="R" style={{ width: 12, height: 16 }} />
            <img src={`${BASE}/icons/vector-12.svg`} alt="E" style={{ width: 10, height: 16 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ width: 1, height: 16 }} />
            <img src={`${BASE}/icons/vector-9.svg`} alt="N" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-7.svg`} alt="V" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-8.svg`} alt="E" style={{ width: 10, height: 16 }} />
            <img src={`${BASE}/icons/vector-9.svg`} alt="N" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-4.svg`} alt="T" style={{ width: 14, height: 17 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ width: 1, height: 16 }} />
            <img src={`${BASE}/icons/vector-6.svg`} alt="O" style={{ width: 12, height: 16 }} />
            <img src={`${BASE}/icons/vector-7.svg`} alt="N" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-2.svg`} alt="." style={{ width: 2, height: 2 }} />
            <img src={`${BASE}/icons/vector-3.svg`} alt="A" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-1.svg`} alt="I" style={{ width: 13, height: 16 }} />
          </div>
        </div>
        <div className="header-actions">
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-21.svg`} alt="Search" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-22.svg`} alt="Settings" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-23.svg`} alt="Notifications" />
            <span className="notification-badge"></span>
          </button>
        </div>
      </header>

      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="sidebar-new-chat">
            <button className="sidebar-btn">
              <div className="sidebar-btn-icon">
                <img src={`${BASE}/icons/svg-39.svg`} alt="" />
              </div>
              <span className="sidebar-btn-text">New Chat</span>
            </button>
          </div>
          <nav className="sidebar-nav">
            <NavLink to="/dashboard" className="sidebar-btn">
              <div className={`sidebar-btn-icon ${isActive('/dashboard') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-24.svg`} alt="" />
              </div>
              <span className={`sidebar-btn-text ${isActive('/dashboard') ? 'active' : ''}`}>Dashboard</span>
            </NavLink>
            <NavLink to="/worklist" className="sidebar-btn">
              <div className={`sidebar-btn-icon ${isActive('/worklist') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-25.svg`} alt="" />
              </div>
              <span className={`sidebar-btn-text ${isActive('/worklist') ? 'active' : ''}`}>Worklist</span>
            </NavLink>
            <NavLink to="/marketplace" className="sidebar-btn">
              <div className={`sidebar-btn-icon ${isActive('/marketplace') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-26.svg`} alt="" />
              </div>
              <span className={`sidebar-btn-text ${isActive('/marketplace') ? 'active' : ''}`}>Marketplace</span>
            </NavLink>
            <NavLink to="/projects" className="sidebar-btn">
              <div className={`sidebar-btn-icon ${isActive('/projects') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-27.svg`} alt="" />
              </div>
              <span className={`sidebar-btn-text ${isActive('/projects') ? 'active' : ''}`}>Projects</span>
            </NavLink>
            <NavLink to="/favorites" className="sidebar-btn">
              <div className={`sidebar-btn-icon ${isActive('/favorites') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-28.svg`} alt="" />
              </div>
              <span className={`sidebar-btn-text ${isActive('/favorites') ? 'active' : ''}`}>Favorites</span>
            </NavLink>
          </nav>
        </div>

        <div className="sidebar-content-scroll">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span className="sidebar-section-title">Projects</span>
              <img src={`${BASE}/icons/svg-29.svg`} alt="" className="sidebar-section-chevron" style={{ transform: projectsOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </button>
            {projectsOpen && (
              <div className="sidebar-section-list">
                <button className="sidebar-section-item">
                  <img src={`${BASE}/icons/svg-30.svg`} alt="" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Create Project</span>
                </button>
                <button className="sidebar-section-item">
                  <img src={`${BASE}/icons/svg-31.svg`} alt="" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Technology Rein…</span>
                </button>
                <button className="sidebar-section-item">
                  <img src={`${BASE}/icons/svg-34.svg`} alt="" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Technology Reinve…</span>
                </button>
                <button className="sidebar-section-item">
                  <img src={`${BASE}/icons/svg-36.svg`} alt="" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Technology Reinve…</span>
                </button>
              </div>
            )}
          </div>

          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span className="sidebar-section-title">Recent Chats</span>
              <img src={`${BASE}/icons/svg-29.svg`} alt="" className="sidebar-section-chevron" style={{ transform: chatsOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </button>
            {chatsOpen && (
              <div className="sidebar-section-list">
                <button className="sidebar-section-item">
                  <img src={`${BASE}/icons/svg-39.svg`} alt="" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Start new chat</span>
                </button>
                <button className="sidebar-section-item">
                  <img src={`${BASE}/icons/svg-40.svg`} alt="" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Technology Reinve…</span>
                </button>
                <button className="sidebar-section-item">
                  <img src={`${BASE}/icons/svg-42.svg`} alt="" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Technology Reinve…</span>
                </button>
                <button className="sidebar-section-item">
                  <img src={`${BASE}/icons/svg-44.svg`} alt="" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Technology Reinve…</span>
                </button>
              </div>
            )}
          </div>

          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header">
              <span className="sidebar-section-title">Archives</span>
              <img src={`${BASE}/icons/svg-46.svg`} alt="" className="sidebar-section-chevron" />
            </button>
          </div>
        </div>

        <div className="sidebar-user">
          <div className="sidebar-user-content">
            <div className="sidebar-avatar">
              <div className="sidebar-avatar-img" style={{ background: '#F3F5F7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 500, color: '#1B203C' }}>MH</div>
              <span className="sidebar-avatar-status"></span>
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

      <button className="fab-chat">
        <img src={`${BASE}/icons/svg-25.svg`} alt="Chat" style={{ filter: 'brightness(0) invert(1)' }} />
      </button>
    </div>
  );
}