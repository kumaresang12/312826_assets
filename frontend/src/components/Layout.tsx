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
          <div className="header-logo-group">
            <img src={`${BASE}/icons/group-2061.svg`} alt="" className="header-logo-circle" />
            <div className="header-logo-text">
              <img src={`${BASE}/icons/vector-13.svg`} alt="R" />
              <img src={`${BASE}/icons/vector-12.svg`} alt="E" />
              <img src={`${BASE}/icons/vector.svg`} alt="I" />
              <img src={`${BASE}/icons/vector-7.svg`} alt="N" />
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
          <button type="button" aria-label="Search">
            <img src={`${BASE}/icons/svg-21.svg`} alt="" />
          </button>
          <button type="button" aria-label="Settings">
            <img src={`${BASE}/icons/svg-22.svg`} alt="" />
          </button>
          <button type="button" aria-label="Notifications">
            <img src={`${BASE}/icons/svg-23.svg`} alt="" />
            <span className="notification-dot" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <div className="sidebar-new-chat">
              <div className="avatar-circle">
                <img src={`${BASE}/icons/svg-39.svg`} alt="" style={{ width: 22, height: 22, background: 'transparent' }} />
              </div>
              <span>New Chat</span>
            </div>
          </div>
          <nav className="sidebar-nav">
            <NavLink to="/dashboard" className={`nav-item ${isActive('/dashboard') ? 'active' : ''}`}>
              <div className="nav-icon">
                <img src={`${BASE}/icons/svg-24.svg`} alt="" />
              </div>
              <span>Dashboard</span>
            </NavLink>
            <NavLink to="/worklist" className={`nav-item ${isActive('/worklist') || isActive('/worklist/grouped') ? 'active' : ''}`}>
              <div className="nav-icon">
                <img src={`${BASE}/icons/svg-25.svg`} alt="" />
              </div>
              <span>Worklist</span>
            </NavLink>
            <NavLink to="/marketplace" className={`nav-item ${isActive('/marketplace') ? 'active' : ''}`}>
              <div className="nav-icon">
                <img src={`${BASE}/icons/svg-26.svg`} alt="" />
              </div>
              <span>Marketplace</span>
            </NavLink>
            <NavLink to="/projects" className={`nav-item ${isActive('/projects') ? 'active' : ''}`}>
              <div className="nav-icon">
                <img src={`${BASE}/icons/svg-27.svg`} alt="" />
              </div>
              <span>Projects</span>
            </NavLink>
            <NavLink to="/favorites" className={`nav-item ${isActive('/favorites') ? 'active' : ''}`}>
              <div className="nav-icon">
                <img src={`${BASE}/icons/svg-28.svg`} alt="" />
              </div>
              <span>Favorites</span>
            </NavLink>
          </nav>
          <div className="sidebar-section">
            <div className="sidebar-divider" />
            <div className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span>Projects</span>
              <img src={`${BASE}/icons/svg-29.svg`} alt="" style={{ transform: projectsOpen ? 'rotate(180deg)' : 'rotate(0deg)' }} />
            </div>
            {projectsOpen && (
              <div className="sidebar-list">
                <div className="sidebar-list-item">
                  <img src={`${BASE}/icons/svg-30.svg`} alt="" />
                  <span>Create Project</span>
                </div>
                <div className="sidebar-list-item-with-chevron">
                  <div className="left">
                    <img src={`${BASE}/icons/svg-31.svg`} alt="" />
                    <span>Technology Rein…</span>
                  </div>
                  <img src={`${BASE}/icons/svg-32.svg`} alt="" className="chevron" />
                </div>
                <div className="sidebar-list-item">
                  <img src={`${BASE}/icons/svg-34.svg`} alt="" />
                  <span>Technology Reinve…</span>
                </div>
                <div className="sidebar-list-item">
                  <img src={`${BASE}/icons/svg-36.svg`} alt="" />
                  <span>Technology Reinve…</span>
                </div>
              </div>
            )}
          </div>
          <div className="sidebar-section">
            <div className="sidebar-divider" />
            <div className="sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span>Recent Chats</span>
              <img src={`${BASE}/icons/svg-29.svg`} alt="" style={{ transform: chatsOpen ? 'rotate(180deg)' : 'rotate(0deg)' }} />
            </div>
            {chatsOpen && (
              <div className="sidebar-list">
                <div className="sidebar-list-item">
                  <img src={`${BASE}/icons/svg-39.svg`} alt="" />
                  <span>Start new chat</span>
                </div>
                <div className="sidebar-list-item">
                  <img src={`${BASE}/icons/svg-40.svg`} alt="" />
                  <span>Technology Reinve…</span>
                </div>
                <div className="sidebar-list-item">
                  <img src={`${BASE}/icons/svg-42.svg`} alt="" />
                  <span>Technology Reinve…</span>
                </div>
                <div className="sidebar-list-item">
                  <img src={`${BASE}/icons/svg-44.svg`} alt="" />
                  <span>Technology Reinve…</span>
                </div>
              </div>
            )}
          </div>
          <div className="sidebar-section">
            <div className="sidebar-divider" />
            <div className="sidebar-section-header">
              <span>Archives</span>
              <img src={`${BASE}/icons/svg-46.svg`} alt="" />
            </div>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar">
              <div style={{ width: 42, height: 42, background: '#F3F5F7', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 500, color: '#1B203C' }}>MH</div>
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
      </main>
      <button className="fab-chat" type="button" aria-label="AI Chat">
        <img src={`${BASE}/icons/svg-39.svg`} alt="" style={{ filter: 'brightness(0) invert(1)' }} />
      </button>
    </div>
  );
}