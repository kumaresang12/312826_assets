import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';
import type { ProjectResponse, ChatResponse, UserProfileResponse } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  hideNav?: boolean;
  projects?: ProjectResponse[];
  chats?: ChatResponse[];
  userProfile?: UserProfileResponse | null;
}

export default function Layout({ children, hideNav, projects = [], chats = [], userProfile }: LayoutProps) {
  const navigate = useNavigate();
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  const handleNewChat = () => {
    navigate('/');
  };

  const handleProjectClick = (id: string) => {
    navigate(`/projects/${id}`);
  };

  const handleChatClick = (id: string) => {
    navigate(`/chats/${id}`);
  };

  const toggleTheme = () => {
    setDarkMode(!darkMode);
    localStorage.setItem('theme', darkMode ? 'light' : 'dark');
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-logo">
          <div className="topbar-logo-icon" />
          <span className="topbar-logo-text">
            <span>RE</span><span>INVENTION.AI</span>
          </span>
        </div>
        <div className="topbar-actions">
          <button className="topbar-action-btn" onClick={() => setSearchOpen(!searchOpen)} aria-label="Search">
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" />
          </button>
          <button className="topbar-action-btn" onClick={toggleTheme} aria-label="Toggle theme">
            <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" />
          </button>
          <button className="topbar-action-btn" onClick={() => setNotificationsOpen(!notificationsOpen)} aria-label="Notifications">
            <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" />
            <span className="notification-dot" />
          </button>
        </div>
      </header>
      {!hideNav && (
        <aside className="sidebar">
          <div>
            <div className="sidebar-top">
              <div className="sidebar-new-chat" onClick={handleNewChat}>
                <div className="new-chat-icon">
                  <img src={`${BASE}/icons/stars-01.svg`} alt="New Chat" style={{ width: 20, height: 20 }} />
                </div>
                <span className="new-chat-text">New Chat</span>
              </div>
            </div>
            <nav className="sidebar-nav">
              <NavLink to="/" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
                <span className="sidebar-nav-icon">
                  <img src={`${BASE}/icons/container.svg`} alt="Dashboard" />
                </span>
                <span className="sidebar-nav-text">Dashboard</span>
              </NavLink>
              <NavLink to="/worklist" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
                <span className="sidebar-nav-icon">
                  <img src={`${BASE}/icons/container-1.svg`} alt="Worklist" />
                </span>
                <span className="sidebar-nav-text">Worklist</span>
              </NavLink>
              <NavLink to="/marketplace" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
                <span className="sidebar-nav-icon">
                  <img src={`${BASE}/icons/container-2.svg`} alt="Marketplace" />
                </span>
                <span className="sidebar-nav-text">Marketplace</span>
              </NavLink>
              <NavLink to="/projects" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
                <span className="sidebar-nav-icon">
                  <img src={`${BASE}/icons/background.svg`} alt="Projects" />
                </span>
                <span className="sidebar-nav-text">Projects</span>
              </NavLink>
              <NavLink to="/favorites" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
                <span className="sidebar-nav-icon">
                  <img src={`${BASE}/icons/bookmark.svg`} alt="Favorites" />
                </span>
                <span className="sidebar-nav-text">Favorites</span>
              </NavLink>
            </nav>
          </div>
          <div className="sidebar-sections">
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <div className="sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
                <span className="sidebar-section-title">Projects</span>
                <img src={`${BASE}/icons/button.svg`} alt="Toggle" className="sidebar-section-toggle" style={{ transform: projectsExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }} />
              </div>
              {projectsExpanded && (
                <div className="sidebar-section-items">
                  <div className="sidebar-section-item" onClick={() => navigate('/projects')}>
                    <img src={`${BASE}/icons/button-1.svg`} alt="Create" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Create Project</span>
                  </div>
                  {projects.slice(0, 3).map(p => (
                    <div key={p.id} className="sidebar-section-item" onClick={() => handleProjectClick(p.id)}>
                      <img src={`${BASE}/icons/button-2.svg`} alt="Project" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">{p.name.length > 18 ? p.name.slice(0, 18) + '…' : p.name}</span>
                      <img src={`${BASE}/icons/button-3.svg`} alt="Expand" className="sidebar-section-item-chevron" />
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <div className="sidebar-section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
                <span className="sidebar-section-title">Recent Chats</span>
                <img src={`${BASE}/icons/button.svg`} alt="Toggle" className="sidebar-section-toggle" style={{ transform: chatsExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }} />
              </div>
              {chatsExpanded && (
                <div className="sidebar-section-items">
                  <div className="sidebar-section-item" onClick={handleNewChat}>
                    <img src={`${BASE}/icons/button-7.svg`} alt="New chat" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Start new chat</span>
                  </div>
                  {chats.slice(0, 3).map(c => (
                    <div key={c.id} className="sidebar-section-item" onClick={() => handleChatClick(c.id)}>
                      <img src={`${BASE}/icons/button-8.svg`} alt="Chat" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">{c.title.length > 20 ? c.title.slice(0, 20) + '…' : c.title}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <div className="sidebar-section-header" onClick={() => setArchivesExpanded(!archivesExpanded)}>
                <span className="sidebar-section-title">Archives</span>
                <img src={`${BASE}/icons/button-11.svg`} alt="Toggle" className="sidebar-section-toggle" style={{ transform: archivesExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }} />
              </div>
            </div>
          </div>
          <div className="sidebar-user">
            <div className="sidebar-user-container" onClick={() => setUserMenuOpen(!userMenuOpen)}>
              <div className="sidebar-user-avatar">
                <img src={userProfile?.avatar_url || `${BASE}/icons/home-4.svg`} alt="Avatar" />
                <span className="sidebar-user-status" />
              </div>
              <div className="sidebar-user-info">
                <span className="sidebar-user-name">{userProfile?.name || 'Matthew Hogger'}</span>
                <span className="sidebar-user-title">{userProfile?.title || 'Solution Architect'}</span>
              </div>
            </div>
          </div>
        </aside>
      )}
      <div className="main-area">
        <main className="page-content">
          {children}
        </main>
      </div>
    </div>
  );
}