import { NavLink, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';
import type { ProjectResponse, ChatResponse, UserProfileResponse } from '../types';
import './Layout.css';

interface LayoutProps {
  children: React.ReactNode;
  projects?: ProjectResponse[];
  recentChats?: ChatResponse[];
  userProfile?: UserProfileResponse | null;
  onCreateProject?: () => void;
}

export default function Layout({ children, projects = [], recentChats = [], userProfile, onCreateProject }: LayoutProps) {
  const navigate = useNavigate();
  const [projectsExpanded, setProjectsExpanded] = React.useState(true);
  const [chatsExpanded, setChatsExpanded] = React.useState(true);
  const [archivesExpanded, setArchivesExpanded] = React.useState(false);
  const [isDarkMode, setIsDarkMode] = React.useState(false);

  const handleThemeToggle = () => {
    setIsDarkMode(!isDarkMode);
    document.body.classList.toggle('dark-mode');
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-logo" onClick={() => navigate('/')}>
          <div className="logo-icon">
            <div className="logo-outer-ring"></div>
            <div className="logo-inner-ring"></div>
          </div>
          <span className="logo-text">
            <span className="logo-re">RE</span>INVENTION.AI
          </span>
        </div>
        <div className="topbar-actions">
          <button className="topbar-btn" onClick={() => navigate('/')}>
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" className="topbar-icon" />
          </button>
          <button className="topbar-btn" onClick={handleThemeToggle}>
            <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" className="topbar-icon" />
          </button>
          <button className="topbar-btn notification-btn" onClick={() => navigate('/notifications')}>
            <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" className="topbar-icon" />
            <span className="notification-dot"></span>
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <button className="new-chat-btn" onClick={() => navigate('/chat/new')}>
            <div className="new-chat-icon">
              <img src={`${BASE}/icons/stars-01.svg`} alt="" className="stars-icon" />
            </div>
            <span className="new-chat-text">New Chat</span>
          </button>
          <nav className="sidebar-nav">
            <NavLink to="/" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
              <div className="nav-icon-wrapper">
                <img src={`${BASE}/icons/container.svg`} alt="" className="nav-icon" />
              </div>
              <span>Dashboard</span>
            </NavLink>
            <NavLink to="/worklist" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
              <div className="nav-icon-wrapper">
                <img src={`${BASE}/icons/container-1.svg`} alt="" className="nav-icon" />
              </div>
              <span>Worklist</span>
            </NavLink>
            <NavLink to="/marketplace" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
              <div className="nav-icon-wrapper">
                <img src={`${BASE}/icons/container-2.svg`} alt="" className="nav-icon" />
              </div>
              <span>Marketplace</span>
            </NavLink>
            <NavLink to="/projects" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
              <div className="nav-icon-wrapper">
                <img src={`${BASE}/icons/background.svg`} alt="" className="nav-icon" />
              </div>
              <span>Projects</span>
            </NavLink>
            <NavLink to="/favorites" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
              <div className="nav-icon-wrapper">
                <img src={`${BASE}/icons/bookmark.svg`} alt="" className="nav-icon" />
              </div>
              <span>Favorites</span>
            </NavLink>
          </nav>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span className="section-title">Projects</span>
              <img src={`${BASE}/icons/button.svg`} alt="" className={`chevron-icon ${projectsExpanded ? 'expanded' : ''}`} />
            </button>
            {projectsExpanded && (
              <div className="section-content">
                <button className="section-item create-item" onClick={onCreateProject}>
                  <img src={`${BASE}/icons/button-1.svg`} alt="" className="item-icon" />
                  <span>Create Project</span>
                </button>
                {projects.slice(0, 3).map((project) => (
                  <button key={project.id} className="section-item" onClick={() => navigate(`/projects/${project.id}`)}>
                    <img src={`${BASE}/icons/button-2.svg`} alt="" className="item-icon" />
                    <span className="item-text">{project.name.length > 18 ? project.name.slice(0, 18) + '…' : project.name}</span>
                    <img src={`${BASE}/icons/button-3.svg`} alt="" className="item-chevron" />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span className="section-title">Recent Chats</span>
              <img src={`${BASE}/icons/button.svg`} alt="" className={`chevron-icon ${chatsExpanded ? 'expanded' : ''}`} />
            </button>
            {chatsExpanded && (
              <div className="section-content">
                <button className="section-item create-item" onClick={() => navigate('/chat/new')}>
                  <img src={`${BASE}/icons/button-7.svg`} alt="" className="item-icon" />
                  <span>Start new chat</span>
                </button>
                {recentChats.slice(0, 3).map((chat) => (
                  <button key={chat.id} className="section-item" onClick={() => navigate(`/chat/${chat.id}`)}>
                    <img src={`${BASE}/icons/button-8.svg`} alt="" className="item-icon" />
                    <span className="item-text">{chat.title.length > 20 ? chat.title.slice(0, 20) + '…' : chat.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setArchivesExpanded(!archivesExpanded)}>
              <span className="section-title">Archives</span>
              <img src={`${BASE}/icons/button-11.svg`} alt="" className={`chevron-icon-right ${archivesExpanded ? 'expanded' : ''}`} />
            </button>
          </div>
        </div>
        <div className="sidebar-bottom">
          <button className="user-profile" onClick={() => navigate('/profile')}>
            <div className="avatar-wrapper">
              <div className="avatar">
                {userProfile?.avatar_url ? (
                  <img src={userProfile.avatar_url} alt={userProfile.name} className="avatar-img" />
                ) : (
                  <div className="avatar-placeholder"></div>
                )}
              </div>
              <span className="status-dot"></span>
            </div>
            <div className="user-info">
              <span className="user-name">{userProfile?.name || 'Matthew Hogger'}</span>
              <span className="user-role">{userProfile?.role || 'Solution Architect'}</span>
            </div>
          </button>
        </div>
      </aside>
      <div className="main-area">
        <main className="page-content">
          {children}
        </main>
      </div>
    </div>
  );
}

import React from 'react';