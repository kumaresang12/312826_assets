import { useNavigate, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { BASE, get_current_user, get_recent_chats, get_notification_count } from '../api-client';
import type { UserResponse, ChatSummary } from '../types';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [recentChats, setRecentChats] = useState<ChatSummary[]>([]);
  const [notificationCount, setNotificationCount] = useState(0);
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(false);
  useEffect(() => {
    const load = async () => {
      try {
        const [u, c, n] = await Promise.all([
          get_current_user(),
          get_recent_chats(5),
          get_notification_count()
        ]);
        setUser(u);
        setRecentChats(c);
        setNotificationCount(n.unread_count);
      } catch (e) {
        console.error(e);
      }
    };
    load();
  }, []);
  const isActive = (path: string) => location.pathname === path;
  return (
    <div className="app-shell">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/vector-14.svg`} alt="logo" className="header-logo-icon" style={{ width: 25, height: 26 }} />
          <img src={`${BASE}/icons/vector-251.svg`} alt="divider" className="header-logo-divider" style={{ width: 1, height: 28 }} />
          <div className="header-logo-text">
            <img src={`${BASE}/icons/group-2061.svg`} alt="reinvention" style={{ width: 24, height: 24 }} />
            <img src={`${BASE}/icons/vector-13.svg`} alt="R" style={{ width: 12, height: 16, marginLeft: 14 }} />
            <img src={`${BASE}/icons/vector-12.svg`} alt="E" style={{ width: 10, height: 16 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ width: 1, height: 16 }} />
            <img src={`${BASE}/icons/vector-7.svg`} alt="N" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-9.svg`} alt="V" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-8.svg`} alt="E" style={{ width: 10, height: 16 }} />
            <img src={`${BASE}/icons/vector-7.svg`} alt="N" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-6.svg`} alt="T" style={{ width: 12, height: 16 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ width: 1, height: 16 }} />
            <img src={`${BASE}/icons/vector-4.svg`} alt="O" style={{ width: 14, height: 17 }} />
            <img src={`${BASE}/icons/vector-3.svg`} alt="N" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-2.svg`} alt="dot" style={{ width: 2, height: 2 }} />
            <img src={`${BASE}/icons/vector-1.svg`} alt="A" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ width: 1, height: 16 }} />
          </div>
        </div>
        <div className="header-actions">
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-21.svg`} alt="search" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-22.svg`} alt="theme" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-23.svg`} alt="notifications" style={{ width: 20, height: 20 }} />
            {notificationCount > 0 && <span className="notification-badge" />}
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <button className="new-chat-btn" onClick={() => navigate('/chat')}>
              <div className="new-chat-avatar">
                <div style={{ width: 34, height: 34, background: 'linear-gradient(135deg, #59C0B7, #D6AD5C)', borderRadius: '50%' }} />
              </div>
              <span className="new-chat-text">New Chat</span>
            </button>
          </div>
          <nav className="sidebar-nav">
            <button className="nav-item" onClick={() => navigate('/')}>
              <div className="nav-icon">
                <img src={`${BASE}/icons/svg-24.svg`} alt="dashboard" style={{ width: 22, height: 22 }} />
              </div>
              <span className="nav-text">Dashboard</span>
            </button>
            <button className="nav-item" onClick={() => navigate('/worklist')}>
              <div className={`nav-icon ${isActive('/worklist') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-25.svg`} alt="worklist" style={{ width: 22, height: 22 }} />
              </div>
              <span className={`nav-text ${isActive('/worklist') ? 'active' : ''}`}>Worklist</span>
            </button>
            <button className="nav-item" onClick={() => {}}>
              <div className="nav-icon">
                <img src={`${BASE}/icons/svg-26.svg`} alt="marketplace" style={{ width: 22, height: 22 }} />
              </div>
              <span className="nav-text">Marketplace</span>
            </button>
            <button className="nav-item" onClick={() => {}}>
              <div className="nav-icon">
                <img src={`${BASE}/icons/svg-27.svg`} alt="projects" style={{ width: 22, height: 22 }} />
              </div>
              <span className="nav-text">Projects</span>
            </button>
            <button className="nav-item" onClick={() => {}}>
              <div className="nav-icon">
                <img src={`${BASE}/icons/svg-28.svg`} alt="favorites" style={{ width: 22, height: 22 }} />
              </div>
              <span className="nav-text">Favorites</span>
            </button>
          </nav>
        </div>
        <div className="sidebar-sections">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span className="section-title">Projects</span>
              <img src={`${BASE}/icons/svg-29.svg`} alt="toggle" className={`section-toggle ${!projectsExpanded ? 'collapsed' : ''}`} style={{ width: 14, height: 14 }} />
            </button>
            {projectsExpanded && (
              <div className="section-items">
                <button className="section-item">
                  <img src={`${BASE}/icons/svg-30.svg`} alt="create" className="section-item-icon" style={{ width: 18, height: 18 }} />
                  <span className="section-item-text">Create Project</span>
                </button>
                <button className="section-item">
                  <img src={`${BASE}/icons/svg-31.svg`} alt="project" className="section-item-icon" style={{ width: 18, height: 18 }} />
                  <span className="section-item-text">Technology Rein…</span>
                  <img src={`${BASE}/icons/svg-32.svg`} alt="expand" style={{ width: 14, height: 14 }} />
                </button>
                <button className="section-item">
                  <img src={`${BASE}/icons/svg-34.svg`} alt="project" className="section-item-icon" style={{ width: 18, height: 18 }} />
                  <span className="section-item-text">Technology Reinve…</span>
                </button>
                <button className="section-item">
                  <img src={`${BASE}/icons/svg-36.svg`} alt="project" className="section-item-icon" style={{ width: 18, height: 18 }} />
                  <span className="section-item-text">Technology Reinve…</span>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span className="section-title">Recent Chats</span>
              <img src={`${BASE}/icons/svg-29.svg`} alt="toggle" className={`section-toggle ${!chatsExpanded ? 'collapsed' : ''}`} style={{ width: 14, height: 14 }} />
            </button>
            {chatsExpanded && (
              <div className="section-items">
                <button className="section-item" onClick={() => navigate('/chat')}>
                  <img src={`${BASE}/icons/svg-39.svg`} alt="new" className="section-item-icon" style={{ width: 18, height: 18 }} />
                  <span className="section-item-text">Start new chat</span>
                </button>
                {recentChats.slice(0, 3).map((chat) => (
                  <button key={chat.id} className="section-item" onClick={() => navigate(`/chat/${chat.id}`)}>
                    <img src={`${BASE}/icons/svg-40.svg`} alt="chat" className="section-item-icon" style={{ width: 18, height: 18 }} />
                    <span className="section-item-text">{chat.title.length > 18 ? chat.title.slice(0, 18) + '…' : chat.title}</span>
                  </button>
                ))}
                {recentChats.length === 0 && (
                  <>
                    <button className="section-item">
                      <img src={`${BASE}/icons/svg-40.svg`} alt="chat" className="section-item-icon" style={{ width: 18, height: 18 }} />
                      <span className="section-item-text">Technology Reinve…</span>
                    </button>
                    <button className="section-item">
                      <img src={`${BASE}/icons/svg-42.svg`} alt="chat" className="section-item-icon" style={{ width: 18, height: 18 }} />
                      <span className="section-item-text">Technology Reinve…</span>
                    </button>
                    <button className="section-item">
                      <img src={`${BASE}/icons/svg-44.svg`} alt="chat" className="section-item-icon" style={{ width: 18, height: 18 }} />
                      <span className="section-item-text">Technology Reinve…</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setArchivesExpanded(!archivesExpanded)}>
              <span className="section-title">Archives</span>
              <img src={`${BASE}/icons/svg-46.svg`} alt="toggle" className={`section-toggle ${!archivesExpanded ? 'collapsed' : ''}`} style={{ width: 14, height: 14 }} />
            </button>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt={user.name} />
              ) : (
                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F3F5F7', fontSize: 14, fontWeight: 500 }}>
                  {user?.name?.split(' ').map(n => n[0]).join('') || 'MH'}
                </div>
              )}
              <span className="user-status" />
            </div>
            <div className="user-info">
              <span className="user-name">{user?.name || 'Matthew Hogger'}</span>
              <span className="user-role">{user?.role || 'Solution Architect'}</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="page-container">
          {children}
        </div>
      </main>
      <button className="fab-button" onClick={() => navigate('/chat')}>
        <div style={{ width: 28, height: 28, background: 'linear-gradient(135deg, #59C0B7, #D6AD5C)', borderRadius: '50%' }} />
      </button>
    </div>
  );
}