import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE, get_user_profile, get_chats, create_chat } from '../api-client';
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
  const [showArchives, setShowArchives] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const profile = await get_user_profile();
        setUserProfile(profile);
      } catch (e) {
        console.error('Failed to load profile:', e);
      }
      try {
        const chatData = await get_chats({ archived: false });
        setChats(chatData.items);
      } catch (e) {
        console.error('Failed to load chats:', e);
      }
    };
    loadData();
  }, []);

  const handleNewChat = async () => {
    try {
      await create_chat({ title: 'New Chat' });
      const chatData = await get_chats({ archived: showArchives });
      setChats(chatData.items);
    } catch (e) {
      console.error('Failed to create chat:', e);
    }
  };

  const handleArchivesToggle = async () => {
    const newArchived = !showArchives;
    setShowArchives(newArchived);
    try {
      const chatData = await get_chats({ archived: newArchived });
      setChats(chatData.items);
    } catch (e) {
      console.error('Failed to load chats:', e);
    }
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
          <img src={`${BASE}/icons/vector-14.svg`} alt="Logo arrow" className="header-logo-arrow" />
          <img src={`${BASE}/icons/group-2061.svg`} alt="Logo icon" className="header-logo-icon" />
          <img src={`${BASE}/icons/vector-251.svg`} alt="Divider" className="header-logo-divider" />
          <div className="header-logo-text">
            <img src={`${BASE}/icons/vector-13.svg`} alt="R" style={{ width: 12, height: 16 }} />
            <img src={`${BASE}/icons/vector-12.svg`} alt="E" style={{ width: 10, height: 16 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ width: 1, height: 16 }} />
            <img src={`${BASE}/icons/vector-10.svg`} alt="N" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-9.svg`} alt="V" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-8.svg`} alt="E" style={{ width: 10, height: 16 }} />
            <img src={`${BASE}/icons/vector-7.svg`} alt="N" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-6.svg`} alt="T" style={{ width: 12, height: 16 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ width: 1, height: 16 }} />
            <img src={`${BASE}/icons/vector-4.svg`} alt="O" style={{ width: 14, height: 17 }} />
            <img src={`${BASE}/icons/vector-3.svg`} alt="N" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-2.svg`} alt="." style={{ width: 2, height: 2 }} />
            <img src={`${BASE}/icons/vector-1.svg`} alt="A" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ width: 1, height: 16 }} />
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
            <span className="notification-badge"></span>
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <button className="new-chat-btn" onClick={handleNewChat}>
              <img src={`${BASE}/icons/svg-49.svg`} alt="New Chat" className="new-chat-avatar" style={{ width: 34, height: 34 }} />
              <span className="new-chat-text">New Chat</span>
            </button>
          </div>
          <nav className="sidebar-nav">
            <button className="nav-item" onClick={() => navigate('/')}>
              <div className="nav-item-icon">
                <img src={`${BASE}/icons/svg-34.svg`} alt="Dashboard" />
              </div>
              <span className="nav-item-text">Dashboard</span>
            </button>
            <button className="nav-item" onClick={() => navigate('/worklist')}>
              <div className={`nav-item-icon ${isActive('/worklist') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-35.svg`} alt="Worklist" />
              </div>
              <span className={`nav-item-text ${isActive('/worklist') ? 'active' : ''}`}>Worklist</span>
            </button>
            <button className="nav-item" onClick={() => navigate('/marketplace')}>
              <div className="nav-item-icon">
                <img src={`${BASE}/icons/svg-36.svg`} alt="Marketplace" />
              </div>
              <span className="nav-item-text">Marketplace</span>
            </button>
            <button className="nav-item" onClick={() => navigate('/projects')}>
              <div className="nav-item-icon">
                <img src={`${BASE}/icons/svg-37.svg`} alt="Projects" />
              </div>
              <span className="nav-item-text">Projects</span>
            </button>
            <button className="nav-item" onClick={() => navigate('/favorites')}>
              <div className="nav-item-icon">
                <img src={`${BASE}/icons/svg-38.svg`} alt="Favorites" />
              </div>
              <span className="nav-item-text">Favorites</span>
            </button>
          </nav>
        </div>
        <div className="sidebar-content">
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span className="sidebar-section-title">Projects</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="Toggle" className="sidebar-section-chevron" style={{ transform: projectsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </button>
            {projectsExpanded && (
              <div className="sidebar-list">
                <button className="sidebar-list-item">
                  <img src={`${BASE}/icons/svg-40.svg`} alt="Create" />
                  <span className="sidebar-list-item-text">Create Project</span>
                </button>
                <button className="sidebar-list-item">
                  <img src={`${BASE}/icons/svg-41.svg`} alt="Project" />
                  <span className="sidebar-list-item-text">Technology Rein…</span>
                </button>
                <button className="sidebar-list-item">
                  <img src={`${BASE}/icons/svg-44.svg`} alt="Project" />
                  <span className="sidebar-list-item-text">Technology Reinve…</span>
                </button>
                <button className="sidebar-list-item">
                  <img src={`${BASE}/icons/svg-46.svg`} alt="Project" />
                  <span className="sidebar-list-item-text">Technology Reinve…</span>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span className="sidebar-section-title">Recent Chats</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="Toggle" className="sidebar-section-chevron" style={{ transform: chatsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </button>
            {chatsExpanded && (
              <div className="sidebar-list">
                <button className="sidebar-list-item" onClick={handleNewChat}>
                  <img src={`${BASE}/icons/svg-49.svg`} alt="New chat" />
                  <span className="sidebar-list-item-text">Start new chat</span>
                </button>
                {chats.slice(0, 3).map(chat => (
                  <button key={chat.id} className="sidebar-list-item">
                    <img src={`${BASE}/icons/svg-50.svg`} alt="Chat" />
                    <span className="sidebar-list-item-text">{chat.title.length > 18 ? chat.title.substring(0, 18) + '…' : chat.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <button className="archives-btn" onClick={handleArchivesToggle}>
              <span className="archives-btn-text">Archives</span>
              <img src={`${BASE}/icons/svg-56.svg`} alt="Archives" className="archives-btn-chevron" />
            </button>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-content">
            <div className="sidebar-user-avatar-wrapper">
              <div className="sidebar-user-avatar" style={{ background: '#F3F5F7' }}></div>
              <span className="sidebar-user-status"></span>
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">{userProfile?.name || 'Matthew Hogger'}</span>
              <span className="sidebar-user-role">{userProfile?.role || 'Solution Architect'}</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
};

export default Layout;