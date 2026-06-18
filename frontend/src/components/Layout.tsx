import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
  projects?: { id: string; name: string }[];
  chats?: { id: string; title: string }[];
  onNewChat?: () => void;
  onCreateProject?: () => void;
  onNotificationsClick?: () => void;
  onSearchClick?: () => void;
  onThemeToggle?: () => void;
}

export default function Layout({
  children,
  projects = [],
  chats = [],
  onNewChat,
  onCreateProject,
  onNotificationsClick,
  onSearchClick,
  onThemeToggle,
}: LayoutProps) {
  const navigate = useNavigate();
  const [projectsExpanded, setProjectsExpanded] = React.useState(true);
  const [chatsExpanded, setChatsExpanded] = React.useState(true);

  return (
    <div className="app-shell">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon" />
        <span className="sidebar-logo-text">
          <span>RE</span>INVENTION.AI
        </span>
      </div>
      <aside className="sidebar">
        <div className="sidebar-top">
          <button className="new-chat-btn" onClick={onNewChat}>
            <div className="new-chat-icon">
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" style={{ width: 20, height: 20 }} />
            </div>
            <span className="new-chat-text">New Chat</span>
          </button>
        </div>
        <nav className="sidebar-nav">
          <NavLink to="/" className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
            <div className="nav-icon-wrapper">
              <img src={`${BASE}/icons/container.svg`} alt="Dashboard" className="nav-icon" />
            </div>
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/worklist" className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
            <div className="nav-icon-wrapper">
              <img src={`${BASE}/icons/container-1.svg`} alt="Worklist" className="nav-icon" />
            </div>
            <span>Worklist</span>
          </NavLink>
          <NavLink to="/marketplace" className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
            <div className="nav-icon-wrapper">
              <img src={`${BASE}/icons/container-2.svg`} alt="Marketplace" className="nav-icon" />
            </div>
            <span>Marketplace</span>
          </NavLink>
          <NavLink to="/projects" className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
            <div className="nav-icon-wrapper">
              <img src={`${BASE}/icons/background.svg`} alt="Projects" className="nav-icon" />
            </div>
            <span>Projects</span>
          </NavLink>
          <NavLink to="/favorites" className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
            <div className="nav-icon-wrapper">
              <img src={`${BASE}/icons/bookmark.svg`} alt="Favorites" className="nav-icon" />
            </div>
            <span>Favorites</span>
          </NavLink>
        </nav>
        <div className="sidebar-middle">
          <div className="sidebar-middle-inner">
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <div className="sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
                <span className="sidebar-section-title">Projects</span>
                <img
                  src={`${BASE}/icons/button.svg`}
                  alt="expand"
                  className="sidebar-section-chevron"
                  style={{ transform: projectsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }}
                />
              </div>
              {projectsExpanded && (
                <div className="sidebar-section-list">
                  <div className="sidebar-list-item" onClick={onCreateProject}>
                    <img src={`${BASE}/icons/button-1.svg`} alt="create" className="sidebar-list-icon" />
                    <span className="sidebar-list-text">Create Project</span>
                  </div>
                  {projects.slice(0, 3).map((p) => (
                    <div key={p.id} className="sidebar-list-item" onClick={() => navigate(`/projects/${p.id}`)}>
                      <img src={`${BASE}/icons/button-2.svg`} alt="project" className="sidebar-list-icon" />
                      <span className="sidebar-list-text">{p.name.length > 18 ? p.name.slice(0, 18) + '…' : p.name}</span>
                      <img src={`${BASE}/icons/button-3.svg`} alt="chevron" className="sidebar-list-chevron" />
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <div className="sidebar-section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
                <span className="sidebar-section-title">Recent Chats</span>
                <img
                  src={`${BASE}/icons/button.svg`}
                  alt="expand"
                  className="sidebar-section-chevron"
                  style={{ transform: chatsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }}
                />
              </div>
              {chatsExpanded && (
                <div className="sidebar-section-list">
                  <div className="sidebar-list-item" onClick={onNewChat}>
                    <img src={`${BASE}/icons/button-7.svg`} alt="new chat" className="sidebar-list-icon" />
                    <span className="sidebar-list-text">Start new chat</span>
                  </div>
                  {chats.slice(0, 3).map((c) => (
                    <div key={c.id} className="sidebar-list-item" onClick={() => navigate(`/chat/${c.id}`)}>
                      <img src={`${BASE}/icons/button-8.svg`} alt="chat" className="sidebar-list-icon" />
                      <span className="sidebar-list-text">{c.title.length > 20 ? c.title.slice(0, 20) + '…' : c.title}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <div className="sidebar-section-header" onClick={() => navigate('/archives')}>
                <span className="sidebar-section-title">Archives</span>
                <img src={`${BASE}/icons/button-11.svg`} alt="expand" className="sidebar-section-chevron" />
              </div>
            </div>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar-wrapper">
              <div className="user-avatar">
                <div style={{ width: 42, height: 42, background: 'var(--color-light)', borderRadius: '50%' }} />
              </div>
              <div className="user-status" />
            </div>
            <div className="user-info">
              <span className="user-name">Matthew Hogger</span>
              <span className="user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <div className="main-area">
        <header className="topbar">
          <div />
          <div className="topbar-right">
            <button className="topbar-icon-btn" onClick={onSearchClick}>
              <img src={`${BASE}/icons/search-lg.svg`} alt="Search" className="topbar-icon" />
            </button>
            <button className="topbar-icon-btn" onClick={onThemeToggle}>
              <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" className="topbar-icon" />
            </button>
            <button className="topbar-icon-btn" onClick={onNotificationsClick}>
              <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" className="topbar-icon" />
              <div className="notification-dot" />
            </button>
          </div>
        </header>
        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}