import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE, get_current_user, get_recent_projects, get_recent_chats, create_chat } from '../api-client';
import type { UserResponse, ProjectResponse, ChatResponse } from '../types';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [recentProjects, setRecentProjects] = useState<ProjectResponse[]>([]);
  const [recentChats, setRecentChats] = useState<ChatResponse[]>([]);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    projects: true,
    recentChats: true,
    archives: false,
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        const [userData, projectsData, chatsData] = await Promise.all([
          get_current_user(),
          get_recent_projects(3),
          get_recent_chats(3),
        ]);
        setUser(userData);
        setRecentProjects(projectsData);
        setRecentChats(chatsData);
      } catch (e) {
        console.error('Failed to load sidebar data:', e);
      }
    };
    loadData();
  }, []);

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handleNewChat = async () => {
    try {
      const chat = await create_chat({ title: 'New Chat' });
      navigate(`/chat/${chat.id}`);
    } catch (e) {
      console.error('Failed to create chat:', e);
    }
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-shell">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/vector-14.svg`} alt="logo" className="header-logo-icon" />
          <img src={`${BASE}/icons/vector-251.svg`} alt="divider" className="header-logo-divider" />
          <div className="header-logo-group">
            <img src={`${BASE}/icons/group-2061.svg`} alt="circle" className="header-logo-circle" />
            <div className="header-logo-text">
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
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-21.svg`} alt="search" />
          </button>
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-22.svg`} alt="settings" />
          </button>
          <button className="header-action-btn notification-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-23.svg`} alt="notifications" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>

      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="sidebar-new-chat">
            <button className="new-chat-btn" onClick={handleNewChat}>
              <div className="new-chat-avatar">
                <img src={`${BASE}/icons/svg-39.svg`} alt="new chat" style={{ width: 18, height: 18 }} />
              </div>
              <span className="new-chat-text">New Chat</span>
            </button>
          </div>

          <nav className="sidebar-nav">
            <button className={`nav-btn ${isActive('/dashboard') ? 'active' : ''}`} onClick={() => navigate('/dashboard')}>
              <div className="nav-icon-wrapper">
                <img src={`${BASE}/icons/svg-24.svg`} alt="dashboard" />
              </div>
              <span className="nav-text">Dashboard</span>
            </button>
            <button className={`nav-btn ${isActive('/worklist') ? 'active' : ''}`} onClick={() => navigate('/worklist')}>
              <div className="nav-icon-wrapper">
                <img src={`${BASE}/icons/svg-25.svg`} alt="worklist" />
              </div>
              <span className="nav-text">Worklist</span>
            </button>
            <button className={`nav-btn ${isActive('/marketplace') ? 'active' : ''}`} onClick={() => navigate('/marketplace')}>
              <div className="nav-icon-wrapper">
                <img src={`${BASE}/icons/svg-26.svg`} alt="marketplace" />
              </div>
              <span className="nav-text">Marketplace</span>
            </button>
            <button className={`nav-btn ${isActive('/projects') ? 'active' : ''}`} onClick={() => navigate('/projects')}>
              <div className="nav-icon-wrapper">
                <img src={`${BASE}/icons/svg-27.svg`} alt="projects" />
              </div>
              <span className="nav-text">Projects</span>
            </button>
            <button className={`nav-btn ${isActive('/favorites') ? 'active' : ''}`} onClick={() => navigate('/favorites')}>
              <div className="nav-icon-wrapper">
                <img src={`${BASE}/icons/svg-28.svg`} alt="favorites" />
              </div>
              <span className="nav-text">Favorites</span>
            </button>
          </nav>
        </div>

        <div className="sidebar-sections">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => toggleSection('projects')}>
              <span className="section-title">Projects</span>
              <img src={`${BASE}/icons/svg-29.svg`} alt="toggle" className={`section-chevron ${!openSections.projects ? 'collapsed' : ''}`} />
            </button>
            {openSections.projects && (
              <div className="section-content">
                <button className="section-item" onClick={() => navigate('/projects')}>
                  <div className="section-item-inner">
                    <img src={`${BASE}/icons/svg-30.svg`} alt="create" className="section-item-icon" />
                    <span className="section-item-text">Create Project</span>
                  </div>
                </button>
                {recentProjects.map(project => (
                  <button key={project.id} className="section-item" onClick={() => navigate(`/projects/${project.id}`)}>
                    <div className="section-item-inner">
                      <img src={`${BASE}/icons/svg-31.svg`} alt="project" className="section-item-icon" />
                      <span className="section-item-text">{project.project_name.length > 18 ? project.project_name.slice(0, 18) + '…' : project.project_name}</span>
                    </div>
                    <div className="section-item-actions">
                      <img src={`${BASE}/icons/svg-32.svg`} alt="expand" className="section-item-chevron" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => toggleSection('recentChats')}>
              <span className="section-title">Recent Chats</span>
              <img src={`${BASE}/icons/svg-29.svg`} alt="toggle" className={`section-chevron ${!openSections.recentChats ? 'collapsed' : ''}`} />
            </button>
            {openSections.recentChats && (
              <div className="section-content">
                <button className="section-item" onClick={handleNewChat}>
                  <div className="section-item-inner">
                    <img src={`${BASE}/icons/svg-39.svg`} alt="new" className="section-item-icon" />
                    <span className="section-item-text">Start new chat</span>
                  </div>
                </button>
                {recentChats.map(chat => (
                  <button key={chat.id} className="section-item" onClick={() => navigate(`/chat/${chat.id}`)}>
                    <div className="section-item-inner">
                      <img src={`${BASE}/icons/svg-40.svg`} alt="chat" className="section-item-icon" />
                      <span className="section-item-text">{chat.title.length > 18 ? chat.title.slice(0, 18) + '…' : chat.title}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => toggleSection('archives')}>
              <span className="section-title">Archives</span>
              <img src={`${BASE}/icons/svg-46.svg`} alt="toggle" className={`section-chevron ${!openSections.archives ? 'collapsed' : ''}`} />
            </button>
            {openSections.archives && (
              <div className="section-content">
                <button className="section-item" onClick={() => navigate('/archives')}>
                  <div className="section-item-inner">
                    <span className="section-item-text">View Archives</span>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar-wrapper">
              <div className="user-avatar">
                {user?.profile_image_url ? (
                  <img src={user.profile_image_url} alt={user.user_name} />
                ) : (
                  <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 500, color: 'var(--color-secondary)' }}>
                    {user?.user_name?.charAt(0) || 'U'}
                  </div>
                )}
              </div>
              <span className="user-status-dot" />
            </div>
            <div className="user-info">
              <span className="user-name">{user?.user_name || 'User'}</span>
              <span className="user-role">{user?.role || 'Role'}</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <div className="main-inner">
          {children}
          <footer className="page-footer">
            <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
          </footer>
        </div>
      </main>

      <button className="floating-chat-btn" onClick={handleNewChat}>
        <img src={`${BASE}/icons/svg-25.svg`} alt="AI Chat" style={{ filter: 'brightness(0) invert(1)' }} />
      </button>
    </div>
  );
}