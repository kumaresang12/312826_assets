import { NavLink, useLocation } from 'react-router-dom';
import { BASE } from '../api-client';
import type { ProjectResponse, ChatResponse, UserProfileResponse } from '../types';
interface LayoutProps {
  children: React.ReactNode;
  projects?: ProjectResponse[];
  recentChats?: ChatResponse[];
  userProfile?: UserProfileResponse | null;
  unreadCount?: number;
  onNewChat?: () => void;
  onStartNewChat?: () => void;
  onProjectClick?: (id: string) => void;
  onChatClick?: (id: string) => void;
  onCreateProject?: () => void;
  onNotificationClick?: () => void;
  onSearchClick?: () => void;
  onThemeToggle?: () => void;
  projectsExpanded?: boolean;
  chatsExpanded?: boolean;
  archivesExpanded?: boolean;
  onToggleProjects?: () => void;
  onToggleChats?: () => void;
  onToggleArchives?: () => void;
}
export default function Layout({
  children,
  projects = [],
  recentChats = [],
  userProfile,
  unreadCount = 0,
  onNewChat,
  onStartNewChat,
  onProjectClick,
  onChatClick,
  onCreateProject,
  onNotificationClick,
  onSearchClick,
  onThemeToggle,
  projectsExpanded = true,
  chatsExpanded = true,
  archivesExpanded = false,
  onToggleProjects,
  onToggleChats,
  onToggleArchives,
}: LayoutProps) {
  const location = useLocation();
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <div className="sidebar-header">
            <button className="new-chat-btn" onClick={onNewChat}>
              <div className="new-chat-icon">
                <img src={`${BASE}/icons/stars-01.svg`} alt="AI" style={{ width: 20, height: 20 }} />
              </div>
              <span className="new-chat-text">New Chat</span>
            </button>
          </div>
          <nav className="sidebar-nav" style={{ marginTop: 0 }}>
            <NavLink to="/" className={({ isActive }) => `nav-item ${isActive && location.pathname === '/' ? 'active' : ''}`}>
              <div className="nav-icon-wrap">
                <img src={`${BASE}/icons/container.svg`} alt="Dashboard" className="nav-icon" />
              </div>
              <span className="nav-label">Dashboard</span>
            </NavLink>
            <NavLink to="/worklist" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <div className="nav-icon-wrap">
                <img src={`${BASE}/icons/container-1.svg`} alt="Worklist" className="nav-icon" />
              </div>
              <span className="nav-label">Worklist</span>
            </NavLink>
            <NavLink to="/marketplace" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <div className="nav-icon-wrap">
                <img src={`${BASE}/icons/container-2.svg`} alt="Marketplace" className="nav-icon" />
              </div>
              <span className="nav-label">Marketplace</span>
            </NavLink>
            <NavLink to="/projects" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <div className="nav-icon-wrap">
                <img src={`${BASE}/icons/background.svg`} alt="Projects" className="nav-icon" />
              </div>
              <span className="nav-label">Projects</span>
            </NavLink>
            <NavLink to="/favorites" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <div className="nav-icon-wrap">
                <img src={`${BASE}/icons/bookmark.svg`} alt="Favorites" className="nav-icon" />
              </div>
              <span className="nav-label">Favorites</span>
            </NavLink>
          </nav>
        </div>
        <div className="sidebar-sections">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={onToggleProjects}>
              <span className="section-title">Projects</span>
              <img src={`${BASE}/icons/button.svg`} alt="expand" className="section-chevron" style={{ transform: projectsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </button>
            {projectsExpanded && (
              <div className="section-list">
                <button className="section-item" onClick={onCreateProject}>
                  <img src={`${BASE}/icons/button-1.svg`} alt="create" className="section-item-icon" />
                  <span className="section-item-text">Create Project</span>
                </button>
                {projects.slice(0, 3).map((p) => (
                  <button key={p.id} className="section-item" onClick={() => onProjectClick?.(p.id)}>
                    <img src={`${BASE}/icons/button-2.svg`} alt="project" className="section-item-icon" />
                    <span className="section-item-text">{p.name.length > 20 ? p.name.slice(0, 17) + '…' : p.name}</span>
                    <img src={`${BASE}/icons/button-3.svg`} alt="chevron" className="section-item-chevron" />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={onToggleChats}>
              <span className="section-title">Recent Chats</span>
              <img src={`${BASE}/icons/button.svg`} alt="expand" className="section-chevron" style={{ transform: chatsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </button>
            {chatsExpanded && (
              <div className="section-list">
                <button className="section-item" onClick={onStartNewChat}>
                  <img src={`${BASE}/icons/button-7.svg`} alt="new chat" className="section-item-icon" />
                  <span className="section-item-text">Start new chat</span>
                </button>
                {recentChats.slice(0, 3).map((c) => (
                  <button key={c.id} className="section-item" onClick={() => onChatClick?.(c.id)}>
                    <img src={`${BASE}/icons/button-8.svg`} alt="chat" className="section-item-icon" />
                    <span className="section-item-text">{c.title.length > 20 ? c.title.slice(0, 17) + '…' : c.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={onToggleArchives}>
              <span className="section-title">Archives</span>
              <img src={`${BASE}/icons/button-11.svg`} alt="expand" className="section-chevron" style={{ transform: archivesExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }} />
            </button>
          </div>
        </div>
        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="user-avatar-wrap">
              {userProfile?.avatar_url ? (
                <img src={userProfile.avatar_url} alt="avatar" className="user-avatar" />
              ) : (
                <div className="user-avatar" style={{ background: 'var(--color-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 500, color: 'var(--color-surface)' }}>
                  {userProfile?.name?.charAt(0) || 'U'}
                </div>
              )}
              <div className="user-status" />
            </div>
            <div className="user-info">
              <span className="user-name">{userProfile?.name || 'Matthew Hogger'}</span>
              <span className="user-title">{userProfile?.title || 'Solution Architect'}</span>
            </div>
          </div>
        </div>
      </aside>
      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <div className="logo-wrap">
              <img src={`${BASE}/icons/home-6.svg`} alt="logo" className="logo-icon" />
              <span className="logo-text"><span>RE</span><span>INVENTION.AI</span></span>
            </div>
          </div>
          <div className="topbar-right">
            <button className="topbar-btn" onClick={onSearchClick} style={{ marginRight: 12 }}>
              <img src={`${BASE}/icons/search-lg.svg`} alt="search" className="topbar-btn-icon" />
            </button>
            <button className="topbar-btn" onClick={onThemeToggle} style={{ marginRight: 12 }}>
              <img src={`${BASE}/icons/moon-01.svg`} alt="theme" className="topbar-btn-icon" />
            </button>
            <button className="topbar-btn" onClick={onNotificationClick}>
              <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" className="topbar-btn-icon" />
              {unreadCount > 0 && <span className="notification-dot" />}
            </button>
          </div>
        </header>
        <main className="page-content">
          {children}
        </main>
      </div>
    </div>
  );
}