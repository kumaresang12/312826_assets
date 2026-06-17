import { NavLink, useNavigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useState, useEffect } from 'react';
import { BASE, get_projects, get_chats, get_user_profile } from '../api-client';
import type { ProjectResponse, ChatResponse, UserProfileResponse } from '../types';

interface LayoutProps {
  children: ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [chats, setChats] = useState<ChatResponse[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfileResponse | null>(null);
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [projectsRes, chatsRes, profileRes] = await Promise.all([
          get_projects({ page_size: 5 }),
          get_chats({ page_size: 5 }),
          get_user_profile()
        ]);
        setProjects(projectsRes.items);
        setChats(chatsRes.items);
        setUserProfile(profileRes);
      } catch (e) {
        console.error('Failed to load sidebar data:', e);
      }
    };
    loadData();
  }, []);

  const handleNewChat = () => {
    navigate('/');
  };

  const handleThemeToggle = () => {
    setDarkMode(!darkMode);
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-logo">
          <div className="topbar-logo-icon">
            <div className="topbar-logo-icon-outer">
              <div className="topbar-logo-icon-inner" />
            </div>
          </div>
          <span className="topbar-logo-text">
            <span>RE</span>INVENTION.AI
          </span>
        </div>
        <div className="topbar-actions">
          <button className="topbar-action-btn" title="Search">
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" />
          </button>
          <button className="topbar-action-btn" onClick={handleThemeToggle} title="Toggle theme">
            <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" />
          </button>
          <button className="topbar-action-btn" title="Notifications">
            <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" />
            <span className="notification-dot" />
          </button>
        </div>
      </header>

      <aside className="sidebar">
        <div className="sidebar-top">
          <button className="new-chat-btn" onClick={handleNewChat}>
            <div className="new-chat-avatar">
              <img src={`${BASE}/icons/stars-01.svg`} alt="New chat" style={{ width: 20, height: 20 }} />
            </div>
            <span className="new-chat-text">New Chat</span>
          </button>
        </div>

        <nav className="sidebar-nav-section">
          <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <div className="nav-icon-wrapper">
              <img src={`${BASE}/icons/container.svg`} alt="Dashboard" />
            </div>
            <span className="nav-label">Dashboard</span>
          </NavLink>
          <NavLink to="/worklist" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <div className="nav-icon-wrapper">
              <img src={`${BASE}/icons/container-1.svg`} alt="Worklist" />
            </div>
            <span className="nav-label">Worklist</span>
          </NavLink>
          <NavLink to="/marketplace" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <div className="nav-icon-wrapper">
              <img src={`${BASE}/icons/container-2.svg`} alt="Marketplace" />
            </div>
            <span className="nav-label">Marketplace</span>
          </NavLink>
          <NavLink to="/projects" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <div className="nav-icon-wrapper">
              <img src={`${BASE}/icons/background.svg`} alt="Projects" />
            </div>
            <span className="nav-label">Projects</span>
          </NavLink>
          <NavLink to="/favorites" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <div className="nav-icon-wrapper">
              <img src={`${BASE}/icons/bookmark.svg`} alt="Favorites" />
            </div>
            <span className="nav-label">Favorites</span>
          </NavLink>
        </nav>

        <div className="sidebar-sections-container">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span className="sidebar-section-title">Projects</span>
              <img 
                src={`${BASE}/icons/button.svg`} 
                alt="Toggle" 
                className="sidebar-section-toggle"
                style={{ transform: projectsExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
              />
            </div>
            {projectsExpanded && (
              <div className="sidebar-section-list">
                <div className="sidebar-list-item" onClick={() => navigate('/projects')}>
                  <img src={`${BASE}/icons/button-1.svg`} alt="Create" className="sidebar-list-item-icon" />
                  <span className="sidebar-list-item-text">Create Project</span>
                </div>
                {projects.map((project) => (
                  <div key={project.id} className="sidebar-list-item" onClick={() => navigate(`/projects/${project.id}`)}>
                    <img src={`${BASE}/icons/button-2.svg`} alt="Project" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">{project.name.length > 18 ? project.name.substring(0, 18) + '…' : project.name}</span>
                    <img src={`${BASE}/icons/button-3.svg`} alt="Expand" className="sidebar-list-item-chevron" />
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
                alt="Toggle" 
                className="sidebar-section-toggle"
                style={{ transform: chatsExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
              />
            </div>
            {chatsExpanded && (
              <div className="sidebar-section-list">
                <div className="sidebar-list-item" onClick={handleNewChat}>
                  <img src={`${BASE}/icons/button-7.svg`} alt="New chat" className="sidebar-list-item-icon" />
                  <span className="sidebar-list-item-text">Start new chat</span>
                </div>
                {chats.map((chat) => (
                  <div key={chat.id} className="sidebar-list-item" onClick={() => navigate(`/chats/${chat.id}`)}>
                    <img src={`${BASE}/icons/button-8.svg`} alt="Chat" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">{chat.title.length > 20 ? chat.title.substring(0, 20) + '…' : chat.title}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setArchivesExpanded(!archivesExpanded)}>
              <span className="sidebar-section-title">Archives</span>
              <img 
                src={`${BASE}/icons/button-11.svg`} 
                alt="Toggle" 
                className="sidebar-section-toggle"
                style={{ transform: archivesExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }}
              />
            </div>
          </div>
        </div>

        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar-wrapper">
              <div className="user-avatar">
                {userProfile?.avatar_url ? (
                  <img src={userProfile.avatar_url} alt={userProfile.name} />
                ) : (
                  <div style={{ width: '100%', height: '100%', background: 'var(--color-light)' }} />
                )}
              </div>
              <div className="user-status-dot" />
            </div>
            <div className="user-info">
              <span className="user-name">{userProfile?.name || 'Matthew Hogger'}</span>
              <span className="user-role">{userProfile?.role || 'Solution Architect'}</span>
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