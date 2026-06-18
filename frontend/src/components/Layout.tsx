import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';
import type { ProjectResponse, ChatResponse, UserResponse } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  projects?: ProjectResponse[];
  recentChats?: ChatResponse[];
  user?: UserResponse | null;
  onNewChat?: () => void;
  onCreateProject?: () => void;
}

export default function Layout({ 
  children, 
  projects = [], 
  recentChats = [], 
  user,
  onNewChat,
  onCreateProject 
}: LayoutProps) {
  const navigate = useNavigate();
  const [projectsExpanded, setProjectsExpanded] = React.useState(true);
  const [chatsExpanded, setChatsExpanded] = React.useState(true);
  const [archivesExpanded, setArchivesExpanded] = React.useState(false);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <div className="sidebar-header">
            <button className="new-chat-btn" onClick={onNewChat}>
              <div className="new-chat-icon">
                <img src={`${BASE}/icons/stars-01.svg`} alt="AI" style={{ width: 22, height: 22, filter: 'brightness(0) invert(1)' }} />
              </div>
              <span className="new-chat-text">New Chat</span>
            </button>
          </div>
          <nav className="sidebar-nav" style={{ marginTop: 0 }}>
            <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <div className="nav-icon-container">
                <img src={`${BASE}/icons/container.svg`} alt="Dashboard" className="nav-icon" />
              </div>
              <span className="nav-label">Dashboard</span>
            </NavLink>
            <NavLink to="/worklist" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <div className="nav-icon-container">
                <img src={`${BASE}/icons/container-1.svg`} alt="Worklist" className="nav-icon" />
              </div>
              <span className="nav-label">Worklist</span>
            </NavLink>
            <NavLink to="/marketplace" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <div className="nav-icon-container">
                <img src={`${BASE}/icons/container-2.svg`} alt="Marketplace" className="nav-icon" />
              </div>
              <span className="nav-label">Marketplace</span>
            </NavLink>
            <NavLink to="/projects" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <div className="nav-icon-container">
                <img src={`${BASE}/icons/background.svg`} alt="Projects" className="nav-icon" />
              </div>
              <span className="nav-label">Projects</span>
            </NavLink>
            <NavLink to="/favorites" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <div className="nav-icon-container">
                <img src={`${BASE}/icons/bookmark.svg`} alt="Favorites" className="nav-icon" />
              </div>
              <span className="nav-label">Favorites</span>
            </NavLink>
          </nav>
        </div>
        <div className="sidebar-sections">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span className="section-title">Projects</span>
              <img 
                src={`${BASE}/icons/button.svg`} 
                alt="toggle" 
                className="section-chevron" 
                style={{ transform: projectsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} 
              />
            </div>
            {projectsExpanded && (
              <div className="section-items">
                <div className="section-item" onClick={onCreateProject}>
                  <img src={`${BASE}/icons/button-1.svg`} alt="create" className="section-item-icon" />
                  <span className="section-item-text">Create Project</span>
                </div>
                {projects.slice(0, 3).map((project) => (
                  <div key={project.id} className="section-item" onClick={() => navigate(`/projects/${project.id}`)}>
                    <img src={`${BASE}/icons/button-2.svg`} alt="project" className="section-item-icon" />
                    <span className="section-item-text">{project.name.length > 18 ? project.name.slice(0, 18) + '…' : project.name}</span>
                    <img src={`${BASE}/icons/button-3.svg`} alt="expand" className="section-item-chevron" />
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span className="section-title">Recent Chats</span>
              <img 
                src={`${BASE}/icons/button.svg`} 
                alt="toggle" 
                className="section-chevron" 
                style={{ transform: chatsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} 
              />
            </div>
            {chatsExpanded && (
              <div className="section-items">
                <div className="section-item" onClick={onNewChat}>
                  <img src={`${BASE}/icons/button-7.svg`} alt="new chat" className="section-item-icon" />
                  <span className="section-item-text">Start new chat</span>
                </div>
                {recentChats.slice(0, 3).map((chat) => (
                  <div key={chat.id} className="section-item" onClick={() => navigate(`/chats/${chat.id}`)}>
                    <img src={`${BASE}/icons/button-8.svg`} alt="chat" className="section-item-icon" />
                    <span className="section-item-text">{chat.title.length > 20 ? chat.title.slice(0, 20) + '…' : chat.title}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="section-header" onClick={() => setArchivesExpanded(!archivesExpanded)}>
              <span className="section-title">Archives</span>
              <img 
                src={`${BASE}/icons/button-11.svg`} 
                alt="toggle" 
                className="section-chevron" 
                style={{ transform: archivesExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }} 
              />
            </div>
          </div>
        </div>
        <div className="sidebar-footer">
          <div className="user-profile" onClick={() => navigate('/profile')}>
            <div className="user-avatar-container">
              <div className="user-avatar">
                {user?.avatar_url ? (
                  <img src={user.avatar_url} alt={user.name} />
                ) : (
                  <div style={{ width: '100%', height: '100%', background: 'var(--color-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 500, color: 'var(--color-accent)' }}>
                    {user?.name?.charAt(0) || 'M'}
                  </div>
                )}
              </div>
              <div className="user-status" />
            </div>
            <div className="user-info">
              <span className="user-name">{user?.name || 'Matthew Hogger'}</span>
              <span className="user-role">{user?.role || 'Solution Architect'}</span>
            </div>
          </div>
        </div>
      </aside>
      <div className="main-area">
        {children}
      </div>
    </div>
  );
}