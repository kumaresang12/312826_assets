import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE, get_current_user, get_chats } from '../api-client';
import type { UserResponse, ChatResponse } from '../types';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [chats, setChats] = useState<ChatResponse[]>([]);
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const userData = await get_current_user();
        setUser(userData);
      } catch (e) {
        console.error('Failed to load user:', e);
      }
    };
    loadUser();
  }, []);

  useEffect(() => {
    const loadChats = async () => {
      try {
        const chatsData = await get_chats({ page_size: 4 });
        setChats(chatsData.data);
      } catch (e) {
        console.error('Failed to load chats:', e);
      }
    };
    loadChats();
  }, []);

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo" onClick={() => navigate('/')}>
          <img src={`${BASE}/icons/vector-14.svg`} alt="Accenture" className="header-logo-icon" style={{ width: 25, height: 26 }} />
          <img src={`${BASE}/icons/group-2061.svg`} alt="Logo" style={{ width: 24, height: 24 }} />
          <img src={`${BASE}/icons/vector-251.svg`} alt="" className="header-logo-divider" style={{ width: 1, height: 28 }} />
          <div className="header-logo-text">
            <img src={`${BASE}/icons/vector-13.svg`} alt="" style={{ width: 12, height: 16 }} />
            <img src={`${BASE}/icons/vector-12.svg`} alt="" style={{ width: 10, height: 16 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="" style={{ width: 1, height: 16 }} />
            <img src={`${BASE}/icons/vector-10.svg`} alt="" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-9.svg`} alt="" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-8.svg`} alt="" style={{ width: 10, height: 16 }} />
            <img src={`${BASE}/icons/vector-7.svg`} alt="" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-6.svg`} alt="" style={{ width: 12, height: 16 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="" style={{ width: 1, height: 16 }} />
            <img src={`${BASE}/icons/vector-4.svg`} alt="" style={{ width: 14, height: 17 }} />
            <img src={`${BASE}/icons/vector-3.svg`} alt="" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-2.svg`} alt="" style={{ width: 2, height: 2 }} />
            <img src={`${BASE}/icons/vector-1.svg`} alt="" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="" style={{ width: 1, height: 16 }} />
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
            <button className="new-chat-btn" onClick={() => navigate('/chat/new')}>
              <img src={`${BASE}/icons/svg-49.svg`} alt="" className="new-chat-avatar" style={{ width: 34, height: 34, borderRadius: '50%', background: '#F3F5F7' }} />
              <span className="new-chat-text">New Chat</span>
            </button>
          </div>
          <nav className="sidebar-nav">
            <button className="nav-item" onClick={() => navigate('/')}>
              <span className="nav-item-icon">
                <img src={`${BASE}/icons/svg-34.svg`} alt="Dashboard" />
              </span>
              <span className="nav-item-text">Dashboard</span>
            </button>
            <button className="nav-item" onClick={() => navigate('/worklist')}>
              <span className={`nav-item-icon ${isActive('/worklist') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-35.svg`} alt="Worklist" />
              </span>
              <span className={`nav-item-text ${isActive('/worklist') ? 'active' : ''}`}>Worklist</span>
            </button>
            <button className="nav-item" onClick={() => navigate('/marketplace')}>
              <span className="nav-item-icon">
                <img src={`${BASE}/icons/svg-36.svg`} alt="Marketplace" />
              </span>
              <span className="nav-item-text">Marketplace</span>
            </button>
            <button className="nav-item" onClick={() => navigate('/projects')}>
              <span className="nav-item-icon">
                <img src={`${BASE}/icons/svg-37.svg`} alt="Projects" />
              </span>
              <span className="nav-item-text">Projects</span>
            </button>
            <button className="nav-item" onClick={() => navigate('/favorites')}>
              <span className="nav-item-icon">
                <img src={`${BASE}/icons/svg-38.svg`} alt="Favorites" />
              </span>
              <span className="nav-item-text">Favorites</span>
            </button>
          </nav>
        </div>
        <div className="sidebar-sections">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span className="section-title">Projects</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="" className={`section-chevron ${!projectsOpen ? 'collapsed' : ''}`} />
            </button>
            {projectsOpen && (
              <div className="section-list">
                <button className="section-item" onClick={() => navigate('/projects/new')}>
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-40.svg`} alt="" className="section-item-icon" />
                    <span className="section-item-text">Create Project</span>
                  </div>
                </button>
                <button className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-41.svg`} alt="" className="section-item-icon" />
                    <span className="section-item-text">Technology Rein…</span>
                  </div>
                  <div className="section-item-actions">
                    <img src={`${BASE}/icons/svg-42.svg`} alt="" className="section-item-chevron" />
                  </div>
                </button>
                <button className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-44.svg`} alt="" className="section-item-icon" />
                    <span className="section-item-text">Technology Reinve…</span>
                  </div>
                </button>
                <button className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-46.svg`} alt="" className="section-item-icon" />
                    <span className="section-item-text">Technology Reinve…</span>
                  </div>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span className="section-title">Recent Chats</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="" className={`section-chevron ${!chatsOpen ? 'collapsed' : ''}`} />
            </button>
            {chatsOpen && (
              <div className="section-list">
                <button className="section-item" onClick={() => navigate('/chat/new')}>
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-49.svg`} alt="" className="section-item-icon" />
                    <span className="section-item-text">Start new chat</span>
                  </div>
                </button>
                {chats.slice(0, 3).map((chat) => (
                  <button key={chat.id} className="section-item" onClick={() => navigate(`/chat/${chat.id}`)}>
                    <div className="section-item-content">
                      <img src={`${BASE}/icons/svg-50.svg`} alt="" className="section-item-icon" />
                      <span className="section-item-text">{chat.title.length > 18 ? chat.title.slice(0, 18) + '…' : chat.title}</span>
                    </div>
                  </button>
                ))}
                {chats.length === 0 && (
                  <>
                    <button className="section-item">
                      <div className="section-item-content">
                        <img src={`${BASE}/icons/svg-50.svg`} alt="" className="section-item-icon" />
                        <span className="section-item-text">Technology Reinve…</span>
                      </div>
                    </button>
                    <button className="section-item">
                      <div className="section-item-content">
                        <img src={`${BASE}/icons/svg-52.svg`} alt="" className="section-item-icon" />
                        <span className="section-item-text">Technology Reinve…</span>
                      </div>
                    </button>
                    <button className="section-item">
                      <div className="section-item-content">
                        <img src={`${BASE}/icons/svg-54.svg`} alt="" className="section-item-icon" />
                        <span className="section-item-text">Technology Reinve…</span>
                      </div>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="archives-link" onClick={() => navigate('/archives')}>
              <span className="archives-text">Archives</span>
              <img src={`${BASE}/icons/svg-56.svg`} alt="" className="archives-chevron" />
            </button>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="user-profile">
            <div className="user-avatar-wrapper">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt={user.name} className="user-avatar" />
              ) : (
                <div className="user-avatar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 500, color: '#75787A' }}>
                  {user?.name?.split(' ').map(n => n[0]).join('') || 'MH'}
                </div>
              )}
              <span className="user-status" />
            </div>
            <div className="user-info">
              <div className="user-name">{user?.name || 'Matthew Hogger'}</div>
              <div className="user-role">{user?.role || 'Solution Architect'}</div>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        {children}
      </main>
      <button className="ai-chat-fab">
        <img src={`${BASE}/icons/svg-35.svg`} alt="AI Chat" style={{ filter: 'brightness(0) invert(1)' }} />
      </button>
    </div>
  );
};

export default Layout;