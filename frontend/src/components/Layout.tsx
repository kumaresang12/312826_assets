import { NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { BASE } from '../api-client';
interface LayoutProps {
  children: React.ReactNode;
  recentProjects?: Array<{ id: string; name: string }>;
  recentChats?: Array<{ id: string; title: string }>;
  onNewChat?: () => void;
}
export default function Layout({ children, recentProjects = [], recentChats = [], onNewChat }: LayoutProps) {
  const navigate = useNavigate();
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-logo">
          <div className="logo-icon">
            <img src={`${BASE}/icons/home-6.svg`} alt="Logo" style={{ width: 24, height: 24 }} />
          </div>
          <span className="logo-text"><span>RE</span><span>INVENTION.AI</span></span>
        </div>
        <div className="topbar-actions">
          <button className="topbar-btn" onClick={() => setShowSearch(!showSearch)} aria-label="Search">
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" />
          </button>
          <button className="topbar-btn" aria-label="Theme">
            <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" />
          </button>
          <button className="topbar-btn" onClick={() => navigate('/notifications')} aria-label="Notifications">
            <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" />
            <span className="notification-dot" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-header">
          <button className="new-chat-btn" onClick={onNewChat}>
            <div className="new-chat-icon">
              <img src={`${BASE}/icons/stars-01.svg`} alt="New Chat" style={{ width: 20, height: 20 }} />
            </div>
            <span className="new-chat-text">New Chat</span>
          </button>
        </div>
        <nav className="sidebar-nav">
          <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon-wrap">
              <img src={`${BASE}/icons/container.svg`} alt="Dashboard" className="nav-icon" />
            </span>
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/worklist" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon-wrap">
              <img src={`${BASE}/icons/container-1.svg`} alt="Worklist" className="nav-icon" />
            </span>
            <span>Worklist</span>
          </NavLink>
          <NavLink to="/marketplace" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon-wrap">
              <img src={`${BASE}/icons/container-2.svg`} alt="Marketplace" className="nav-icon" />
            </span>
            <span>Marketplace</span>
          </NavLink>
          <NavLink to="/projects" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon-wrap">
              <img src={`${BASE}/icons/background.svg`} alt="Projects" className="nav-icon" />
            </span>
            <span>Projects</span>
          </NavLink>
          <NavLink to="/favorites" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon-wrap">
              <img src={`${BASE}/icons/bookmark.svg`} alt="Favorites" className="nav-icon" />
            </span>
            <span>Favorites</span>
          </NavLink>
        </nav>
        <div className="sidebar-content">
          <div className="sidebar-scroll">
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
                <span className="section-title">Projects</span>
                <img src={`${BASE}/icons/button.svg`} alt="Toggle" className="section-chevron" style={{ transform: projectsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
              </button>
              {projectsExpanded && (
                <div className="section-list">
                  <button className="section-item" onClick={() => navigate('/projects')}>
                    <img src={`${BASE}/icons/button-1.svg`} alt="Create" className="section-item-icon" />
                    <span className="section-item-text">Create Project</span>
                  </button>
                  {recentProjects.slice(0, 3).map(p => (
                    <button key={p.id} className="section-item" onClick={() => navigate(`/projects/${p.id}`)}>
                      <img src={`${BASE}/icons/button-2.svg`} alt="Project" className="section-item-icon" />
                      <span className="section-item-text">{p.name.length > 18 ? p.name.slice(0, 18) + '…' : p.name}</span>
                      <img src={`${BASE}/icons/button-3.svg`} alt="Expand" className="section-item-chevron" />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
                <span className="section-title">Recent Chats</span>
                <img src={`${BASE}/icons/button.svg`} alt="Toggle" className="section-chevron" style={{ transform: chatsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
              </button>
              {chatsExpanded && (
                <div className="section-list">
                  <button className="section-item" onClick={onNewChat}>
                    <img src={`${BASE}/icons/button-7.svg`} alt="New Chat" className="section-item-icon" />
                    <span className="section-item-text">Start new chat</span>
                  </button>
                  {recentChats.slice(0, 3).map(c => (
                    <button key={c.id} className="section-item" onClick={() => navigate(`/chats/${c.id}`)}>
                      <img src={`${BASE}/icons/button-8.svg`} alt="Chat" className="section-item-icon" />
                      <span className="section-item-text">{c.title.length > 20 ? c.title.slice(0, 20) + '…' : c.title}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="section-header" onClick={() => setArchivesExpanded(!archivesExpanded)}>
                <span className="section-title">Archives</span>
                <img src={`${BASE}/icons/button-11.svg`} alt="Toggle" className="section-chevron" style={{ transform: archivesExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }} />
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-footer">
          <div className="user-profile" onClick={() => setShowUserMenu(!showUserMenu)} style={{ cursor: 'pointer' }}>
            <div className="user-avatar-wrap">
              <div className="user-avatar">
                <div style={{ width: 42, height: 42, background: 'var(--color-light)', borderRadius: '50%' }} />
              </div>
              <span className="user-status" />
            </div>
            <div className="user-info">
              <span className="user-name">Matthew Hogger</span>
              <span className="user-role">Solution Architect</span>
            </div>
          </div>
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