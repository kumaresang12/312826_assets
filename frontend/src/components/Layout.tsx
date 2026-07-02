import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: 'svg.svg' },
    { path: '/worklist', label: 'Worklist', icon: 'svg-1.svg' },
    { path: '/marketplace', label: 'Marketplace', icon: 'svg-2.svg' },
    { path: '/projects', label: 'Projects', icon: 'svg-3.svg' },
    { path: '/favorites', label: 'Favorites', icon: 'bookmark.svg' },
  ];

  const projects = [
    { id: '1', name: 'Technology Reinv…' },
    { id: '2', name: 'Technology Reinventi…' },
    { id: '3', name: 'Technology Reinventi…' },
  ];

  const recentChats = [
    { id: '1', name: 'Technology Reinventi…' },
    { id: '2', name: 'Technology Reinventi…' },
    { id: '3', name: 'Technology Reinventi…' },
  ];

  const handleNewChat = () => {
    navigate('/');
  };

  const handleNavClick = (path: string) => {
    navigate(path);
  };

  const handleProjectClick = (id: string) => {
    navigate(`/projects/${id}`);
  };

  const handleChatClick = (id: string) => {
    navigate(`/chats/${id}`);
  };

  const handleCreateProject = () => {
    navigate('/projects');
  };

  const handleStartNewChat = () => {
    navigate('/');
  };

  return (
    <div className="app-layout">
      <div className="topbar">
        <div className="topbar-logo">
          <img src={`${BASE}/icons/group-2061.svg`} alt="Logo" className="logo-icon" />
          <span className="logo-text">
            <span>RE</span>
            <span>INVENTION.AI</span>
          </span>
        </div>
        <div className="topbar-actions">
          <button className="topbar-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" />
          </button>
          <button className="topbar-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" />
          </button>
          <button className="topbar-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" />
            <span className="notification-badge"></span>
          </button>
        </div>
      </div>
      <aside className="sidebar">
        <div className="sidebar-top">
          <button className="new-chat-btn" onClick={handleNewChat}>
            <div className="new-chat-icon"></div>
            <span className="new-chat-text">New Chat</span>
          </button>
        </div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <button
              key={item.path}
              className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
              onClick={() => handleNavClick(item.path)}
            >
              <div className="nav-icon-container">
                <img src={`${BASE}/icons/${item.icon}`} alt={item.label} className="nav-icon" />
              </div>
              <span className="nav-text">{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-sections">
          <div className="sidebar-section-container">
            <div className="sidebar-divider"></div>
            <div className="sidebar-section">
              <button className="section-header">
                <span className="section-title">Projects</span>
                <img src={`${BASE}/icons/svg-4.svg`} alt="Toggle" className="section-chevron" />
              </button>
              <div className="section-list">
                <button className="section-item" onClick={handleCreateProject}>
                  <img src={`${BASE}/icons/svg-5.svg`} alt="Create" className="section-item-icon" />
                  <span className="section-item-text">Create Project</span>
                </button>
                {projects.map((project) => (
                  <button
                    key={project.id}
                    className="section-item"
                    onClick={() => handleProjectClick(project.id)}
                  >
                    <img src={`${BASE}/icons/svg-6.svg`} alt="Project" className="section-item-icon" />
                    <span className="section-item-text">{project.name}</span>
                    <img src={`${BASE}/icons/svg-7.svg`} alt="Expand" className="section-item-chevron" />
                  </button>
                ))}
              </div>
            </div>
            <div className="sidebar-divider"></div>
            <div className="sidebar-section">
              <button className="section-header">
                <span className="section-title">Recent Chats</span>
                <img src={`${BASE}/icons/svg-4.svg`} alt="Toggle" className="section-chevron" />
              </button>
              <div className="section-list">
                <button className="section-item" onClick={handleStartNewChat}>
                  <img src={`${BASE}/icons/svg-11.svg`} alt="New Chat" className="section-item-icon" />
                  <span className="section-item-text">Start new chat</span>
                </button>
                {recentChats.map((chat) => (
                  <button
                    key={chat.id}
                    className="section-item"
                    onClick={() => handleChatClick(chat.id)}
                  >
                    <img src={`${BASE}/icons/svg-12.svg`} alt="Chat" className="section-item-icon" />
                    <span className="section-item-text">{chat.name}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="sidebar-divider"></div>
            <div className="sidebar-section">
              <button className="section-header">
                <span className="section-title">Archives</span>
                <img src={`${BASE}/icons/svg-15.svg`} alt="Toggle" className="section-chevron" />
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar-container">
              <div className="user-avatar">
                <div style={{ width: '100%', height: '100%', background: 'var(--color-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: 500, color: 'var(--color-surface)' }}>MH</div>
              </div>
              <span className="user-status"></span>
            </div>
            <div className="user-info">
              <span className="user-name">Matthew Hogger</span>
              <span className="user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-wrapper">
        <div className="main-content">
          {children}
        </div>
      </main>
    </div>
  );
}