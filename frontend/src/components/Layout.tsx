import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
  userProfile?: { name: string; role: string; avatar_url: string | null } | null;
  notificationCount?: number;
  recentProjects?: Array<{ id: string; name: string }>;
  recentChats?: Array<{ id: string; title: string }>;
  onNewChat?: () => void;
  onCreateProject?: () => void;
}

export default function Layout({
  children,
  userProfile,
  notificationCount = 0,
  recentProjects = [],
  recentChats = [],
  onNewChat,
  onCreateProject,
}: LayoutProps) {
  const navigate = useNavigate();
  const [projectsExpanded, setProjectsExpanded] = React.useState(true);
  const [chatsExpanded, setChatsExpanded] = React.useState(true);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="sidebar-new-chat">
            <button className="new-chat-btn" onClick={onNewChat}>
              <span className="new-chat-icon-wrap">
                <img src={`${BASE}/icons/stars-01.svg`} alt="AI" style={{ width: 18, height: 18 }} />
              </span>
              <span className="new-chat-text">New Chat</span>
            </button>
          </div>
          <nav className="sidebar-nav">
            <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span className="nav-icon-wrap">
                <img src={`${BASE}/icons/container.svg`} alt="Dashboard" style={{ width: 22, height: 22 }} />
              </span>
              <span className="nav-label">Dashboard</span>
            </NavLink>
            <NavLink to="/worklist" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span className="nav-icon-wrap">
                <img src={`${BASE}/icons/container-1.svg`} alt="Worklist" style={{ width: 22, height: 22 }} />
              </span>
              <span className="nav-label">Worklist</span>
            </NavLink>
            <NavLink to="/marketplace" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span className="nav-icon-wrap">
                <img src={`${BASE}/icons/container-2.svg`} alt="Marketplace" style={{ width: 22, height: 22 }} />
              </span>
              <span className="nav-label">Marketplace</span>
            </NavLink>
            <NavLink to="/projects" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span className="nav-icon-wrap">
                <img src={`${BASE}/icons/background.svg`} alt="Projects" style={{ width: 22, height: 22 }} />
              </span>
              <span className="nav-label">Projects</span>
            </NavLink>
            <NavLink to="/favorites" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span className="nav-icon-wrap">
                <img src={`${BASE}/icons/bookmark.svg`} alt="Favorites" style={{ width: 22, height: 22 }} />
              </span>
              <span className="nav-label">Favorites</span>
            </NavLink>
          </nav>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span className="section-title">Projects</span>
              <img
                src={`${BASE}/icons/button.svg`}
                alt="toggle"
                style={{ width: 14, height: 14, transform: projectsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }}
              />
            </button>
            {projectsExpanded && (
              <div className="section-items">
                <button className="section-item create-item" onClick={onCreateProject}>
                  <img src={`${BASE}/icons/button-1.svg`} alt="Create" style={{ width: 18, height: 18 }} />
                  <span>Create Project</span>
                </button>
                {recentProjects.slice(0, 3).map((project) => (
                  <button key={project.id} className="section-item" onClick={() => navigate(`/projects/${project.id}`)}>
                    <img src={`${BASE}/icons/button-2.svg`} alt="Project" style={{ width: 18, height: 18 }} />
                    <span className="truncate-text">{project.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span className="section-title">Recent Chats</span>
              <img
                src={`${BASE}/icons/button.svg`}
                alt="toggle"
                style={{ width: 14, height: 14, transform: chatsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }}
              />
            </button>
            {chatsExpanded && (
              <div className="section-items">
                <button className="section-item create-item" onClick={onNewChat}>
                  <img src={`${BASE}/icons/button-7.svg`} alt="New Chat" style={{ width: 18, height: 18 }} />
                  <span>Start new chat</span>
                </button>
                {recentChats.slice(0, 3).map((chat) => (
                  <button key={chat.id} className="section-item" onClick={() => navigate(`/chats/${chat.id}`)}>
                    <img src={`${BASE}/icons/button-8.svg`} alt="Chat" style={{ width: 18, height: 18 }} />
                    <span className="truncate-text">{chat.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <NavLink to="/archives" className="section-header archive-link">
              <span className="section-title">Archives</span>
              <img src={`${BASE}/icons/button-11.svg`} alt="arrow" style={{ width: 14, height: 14 }} />
            </NavLink>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar">
              {userProfile?.avatar_url ? (
                <img src={userProfile.avatar_url} alt={userProfile.name} />
              ) : (
                <div className="avatar-placeholder" />
              )}
              <span className="online-indicator" />
            </div>
            <div className="user-info">
              <span className="user-name">{userProfile?.name || 'User'}</span>
              <span className="user-role">{userProfile?.role || 'Member'}</span>
            </div>
          </div>
        </div>
      </aside>
      <div className="main-area">
        <header className="topbar">
          <div className="topbar-logo">
            <div className="logo-icon">
              <img src={`${BASE}/icons/home-6.svg`} alt="Logo" style={{ width: 24, height: 24 }} />
            </div>
            <span className="logo-text">
              <span className="logo-re">RE</span>INVENTION.AI
            </span>
          </div>
          <div className="topbar-actions">
            <button className="icon-button" onClick={() => {}}>
              <img src={`${BASE}/icons/search-lg.svg`} alt="Search" style={{ width: 20, height: 20 }} />
            </button>
            <button className="icon-button" onClick={() => {}}>
              <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" style={{ width: 20, height: 20 }} />
            </button>
            <button className="icon-button notification-btn" onClick={() => navigate('/notifications')}>
              <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" style={{ width: 20, height: 20 }} />
              {notificationCount > 0 && <span className="notification-badge" />}
            </button>
          </div>
        </header>
        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}