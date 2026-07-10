import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE, get_user_profile, get_recent_projects, get_recent_chats, create_chat, record_project_access } from '../api-client';
import type { UserProfileResponse, ProjectSummaryResponse, ChatSummaryResponse } from '../types';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<UserProfileResponse | null>(null);
  const [recentProjects, setRecentProjects] = useState<ProjectSummaryResponse[]>([]);
  const [recentChats, setRecentChats] = useState<ChatSummaryResponse[]>([]);
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [userRes, projectsRes, chatsRes] = await Promise.all([
          get_user_profile(),
          get_recent_projects(3),
          get_recent_chats(3),
        ]);
        setUser(userRes);
        setRecentProjects(projectsRes);
        setRecentChats(chatsRes);
      } catch (e) {
        console.error(e);
      }
    };
    loadData();
  }, []);

  const handleNewChat = async () => {
    try {
      const chat = await create_chat();
      navigate(`/chat/${chat.id}`);
    } catch (e) {
      console.error(e);
    }
  };

  const handleProjectClick = async (id: string) => {
    try {
      await record_project_access(id);
      navigate(`/projects/${id}`);
    } catch (e) {
      console.error(e);
    }
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <div className="header-logo-icon">
            <img src={`${BASE}/icons/vector-14.svg`} alt="logo" style={{ width: 25, height: 26 }} />
          </div>
          <div className="header-divider" />
          <div className="header-brand">
            <div className="header-brand-ring">
              <img src={`${BASE}/icons/group-2061.svg`} alt="ring" />
            </div>
            <div className="header-brand-text">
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
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-21.svg`} alt="search" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-22.svg`} alt="settings" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-23.svg`} alt="notifications" />
            <span className="notification-dot" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="sidebar-new-chat">
            <button className="new-chat-btn" onClick={handleNewChat}>
              <div className="avatar-circle">
                <img src={`${BASE}/icons/svg-39.svg`} alt="new" style={{ width: 18, height: 18 }} />
              </div>
              <span>New Chat</span>
            </button>
          </div>
          <nav className="sidebar-nav">
            <button className={`nav-item ${isActive('/') ? 'active' : ''}`} onClick={() => navigate('/')}>
              <div className="icon-wrapper">
                <img src={`${BASE}/icons/svg-24.svg`} alt="dashboard" />
              </div>
              <span>Dashboard</span>
            </button>
            <button className={`nav-item ${isActive('/worklist') ? 'active' : ''}`} onClick={() => navigate('/worklist')}>
              <div className="icon-wrapper">
                <img src={`${BASE}/icons/svg-25.svg`} alt="worklist" />
              </div>
              <span>Worklist</span>
            </button>
            <button className={`nav-item ${isActive('/marketplace') ? 'active' : ''}`} onClick={() => navigate('/marketplace')}>
              <div className="icon-wrapper">
                <img src={`${BASE}/icons/svg-26.svg`} alt="marketplace" />
              </div>
              <span>Marketplace</span>
            </button>
            <button className={`nav-item ${isActive('/projects') ? 'active' : ''}`} onClick={() => navigate('/projects')}>
              <div className="icon-wrapper">
                <img src={`${BASE}/icons/svg-27.svg`} alt="projects" />
              </div>
              <span>Projects</span>
            </button>
            <button className={`nav-item ${isActive('/favorites') ? 'active' : ''}`} onClick={() => navigate('/favorites')}>
              <div className="icon-wrapper">
                <img src={`${BASE}/icons/svg-28.svg`} alt="favorites" />
              </div>
              <span>Favorites</span>
            </button>
          </nav>
        </div>
        <div className="sidebar-section">
          <div className="sidebar-divider" />
          <div className="section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
            <span>Projects</span>
            <img src={`${BASE}/icons/svg-29.svg`} alt="toggle" style={{ transform: projectsOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
          </div>
          {projectsOpen && (
            <div className="section-list">
              <div className="section-item" onClick={() => {}}>
                <img src={`${BASE}/icons/svg-30.svg`} alt="create" />
                <span>Create Project</span>
              </div>
              {recentProjects.map(p => (
                <div key={p.id} className="section-item" onClick={() => handleProjectClick(p.id)}>
                  <img src={`${BASE}/icons/svg-31.svg`} alt="project" />
                  <span>{p.name.length > 18 ? p.name.slice(0, 18) + '…' : p.name}</span>
                </div>
              ))}
            </div>
          )}
          <div className="sidebar-divider" />
          <div className="section-header" onClick={() => setChatsOpen(!chatsOpen)}>
            <span>Recent Chats</span>
            <img src={`${BASE}/icons/svg-29.svg`} alt="toggle" style={{ transform: chatsOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
          </div>
          {chatsOpen && (
            <div className="section-list">
              <div className="section-item" onClick={handleNewChat}>
                <img src={`${BASE}/icons/svg-39.svg`} alt="new" />
                <span>Start new chat</span>
              </div>
              {recentChats.map(c => (
                <div key={c.id} className="section-item" onClick={() => navigate(`/chat/${c.id}`)}>
                  <img src={`${BASE}/icons/svg-40.svg`} alt="chat" />
                  <span>{(c.title || 'Untitled').length > 18 ? (c.title || 'Untitled').slice(0, 18) + '…' : (c.title || 'Untitled')}</span>
                </div>
              ))}
            </div>
          )}
          <div className="sidebar-divider" />
          <button className="archives-btn" onClick={() => navigate('/archives')}>
            <span>Archives</span>
            <img src={`${BASE}/icons/svg-46.svg`} alt="arrow" />
          </button>
        </div>
        <div className="sidebar-user">
          <div className="user-profile">
            <div className="user-avatar">
              <img src={user?.avatar_url || `${BASE}/icons/svg-24.svg`} alt="avatar" />
              <span className="user-status" />
            </div>
            <div className="user-info">
              <span className="user-name">{user?.name || 'Loading...'}</span>
              <span className="user-role">{user?.role || ''}</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="main-inner">
          {children}
        </div>
      </main>
      <button className="floating-chat-btn" onClick={handleNewChat}>
        <img src={`${BASE}/icons/svg-39.svg`} alt="chat" />
      </button>
    </div>
  );
};

export default Layout;