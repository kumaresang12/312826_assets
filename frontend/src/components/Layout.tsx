import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE, get_user_profile, get_chats } from '../api-client';
import type { UserProfileResponse, ChatSummary } from '../types';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [userProfile, setUserProfile] = useState<UserProfileResponse | null>(null);
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [profile, chatsData] = await Promise.all([
          get_user_profile(),
          get_chats({ archived: false, page_size: 4 })
        ]);
        setUserProfile(profile);
        setChats(chatsData.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadData();
  }, []);

  const isActive = (path: string) => location.pathname === path;

  const projects = [
    { id: '1', name: 'Technology Rein...' },
    { id: '2', name: 'Technology Reinve...' },
    { id: '3', name: 'Technology Reinve...' }
  ];

  return (
    <div className="app-shell">
      <header className="header">
        <div className="header-logo" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
          <img src={`${BASE}/icons/vector-14.svg`} alt="Logo" className="header-logo-icon" />
          <img src={`${BASE}/icons/vector-251.svg`} alt="" className="header-logo-divider" />
          <div className="header-logo-group">
            <img src={`${BASE}/icons/group-2061.svg`} alt="" className="header-logo-circle" />
            <div className="header-logo-text">
              <img src={`${BASE}/icons/vector-13.svg`} alt="" />
              <img src={`${BASE}/icons/vector-12.svg`} alt="" />
              <img src={`${BASE}/icons/vector.svg`} alt="" />
              <img src={`${BASE}/icons/vector-10.svg`} alt="" />
              <img src={`${BASE}/icons/vector-9.svg`} alt="" />
              <img src={`${BASE}/icons/vector-8.svg`} alt="" />
              <img src={`${BASE}/icons/vector-7.svg`} alt="" />
              <img src={`${BASE}/icons/vector-6.svg`} alt="" />
              <img src={`${BASE}/icons/vector.svg`} alt="" />
              <img src={`${BASE}/icons/vector-4.svg`} alt="" />
              <img src={`${BASE}/icons/vector-3.svg`} alt="" />
              <img src={`${BASE}/icons/vector-2.svg`} alt="" />
              <img src={`${BASE}/icons/vector-1.svg`} alt="" />
              <img src={`${BASE}/icons/vector.svg`} alt="" />
            </div>
          </div>
        </div>
        <div className="header-actions">
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-31.svg`} alt="Search" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-32.svg`} alt="Settings" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-33.svg`} alt="Notifications" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <button className="new-chat-btn">
              <div className="new-chat-avatar">
                <img src={`${BASE}/icons/svg-34.svg`} alt="" style={{ width: 22, height: 22 }} />
              </div>
              <span className="new-chat-text">New Chat</span>
            </button>
          </div>
          <nav className="sidebar-nav">
            <button className="nav-item" onClick={() => navigate('/')}>
              <div className="nav-item-icon">
                <img src={`${BASE}/icons/svg-34.svg`} alt="" />
              </div>
              <span className="nav-item-text">Dashboard</span>
            </button>
            <button className="nav-item" onClick={() => navigate('/worklist')}>
              <div className={`nav-item-icon ${isActive('/worklist') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-35.svg`} alt="" />
              </div>
              <span className={`nav-item-text ${isActive('/worklist') ? 'active' : ''}`}>Worklist</span>
            </button>
            <button className="nav-item" onClick={() => navigate('/marketplace')}>
              <div className="nav-item-icon">
                <img src={`${BASE}/icons/svg-36.svg`} alt="" />
              </div>
              <span className="nav-item-text">Marketplace</span>
            </button>
            <button className="nav-item" onClick={() => navigate('/projects')}>
              <div className="nav-item-icon">
                <img src={`${BASE}/icons/svg-37.svg`} alt="" />
              </div>
              <span className="nav-item-text">Projects</span>
            </button>
            <button className="nav-item" onClick={() => navigate('/favorites')}>
              <div className="nav-item-icon">
                <img src={`${BASE}/icons/svg-38.svg`} alt="" />
              </div>
              <span className="nav-item-text">Favorites</span>
            </button>
          </nav>
        </div>
        <div className="sidebar-content">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span className="section-header-text">Projects</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="" className={`section-header-icon ${!projectsExpanded ? 'collapsed' : ''}`} />
            </button>
            {projectsExpanded && (
              <div className="section-list">
                <button className="section-item">
                  <img src={`${BASE}/icons/svg-40.svg`} alt="" className="section-item-icon" />
                  <span className="section-item-text">Create Project</span>
                </button>
                {projects.map((p) => (
                  <button key={p.id} className="section-item">
                    <img src={`${BASE}/icons/svg-41.svg`} alt="" className="section-item-icon" />
                    <span className="section-item-text">{p.name}</span>
                    <div className="section-item-actions">
                      <img src={`${BASE}/icons/svg-42.svg`} alt="" className="section-item-expand" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span className="section-header-text">Recent Chats</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="" className={`section-header-icon ${!chatsExpanded ? 'collapsed' : ''}`} />
            </button>
            {chatsExpanded && (
              <div className="section-list">
                <button className="section-item">
                  <img src={`${BASE}/icons/svg-49.svg`} alt="" className="section-item-icon" />
                  <span className="section-item-text">Start new chat</span>
                </button>
                {chats.length > 0 ? chats.map((c) => (
                  <button key={c.id} className="section-item">
                    <img src={`${BASE}/icons/svg-50.svg`} alt="" className="section-item-icon" />
                    <span className="section-item-text">{c.title.length > 18 ? c.title.slice(0, 18) + '...' : c.title}</span>
                  </button>
                )) : (
                  <>
                    <button className="section-item">
                      <img src={`${BASE}/icons/svg-50.svg`} alt="" className="section-item-icon" />
                      <span className="section-item-text">Technology Reinve...</span>
                    </button>
                    <button className="section-item">
                      <img src={`${BASE}/icons/svg-52.svg`} alt="" className="section-item-icon" />
                      <span className="section-item-text">Technology Reinve...</span>
                    </button>
                    <button className="section-item">
                      <img src={`${BASE}/icons/svg-54.svg`} alt="" className="section-item-icon" />
                      <span className="section-item-text">Technology Reinve...</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="archives-btn">
              <span className="archives-btn-text">Archives</span>
              <img src={`${BASE}/icons/svg-56.svg`} alt="" className="archives-btn-icon" />
            </button>
          </div>
        </div>
        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="user-avatar-container">
              <div className="user-avatar">
                {userProfile?.avatar_url ? (
                  <img src={userProfile.avatar_url} alt="" />
                ) : (
                  <div style={{ width: '100%', height: '100%', background: 'var(--color-bg)' }} />
                )}
              </div>
              <div className="user-status" />
            </div>
            <div className="user-info">
              <span className="user-name">{userProfile?.name || 'Matthew Hogger'}</span>
              <span className="user-role">{userProfile?.role || 'Solution Architect'}</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        {children}
        <footer className="app-footer">
          <span className="footer-copyright">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
      <button className="ai-chat-btn">
        <img src={`${BASE}/icons/svg-35.svg`} alt="AI Chat" style={{ filter: 'brightness(0) invert(1)' }} />
      </button>
    </div>
  );
};

export default Layout;