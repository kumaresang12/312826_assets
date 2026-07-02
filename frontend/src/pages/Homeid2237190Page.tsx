import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_current_user, get_chat_sessions, get_notifications, get_notification_count } from '../api-client';
import type { UserResponse, ChatSessionResponse, NotificationResponse } from '../types';

export default function Homeid2237190Page() {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [chatSessions, setChatSessions] = useState<ChatSessionResponse[]>([]);
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [chatInput, setChatInput] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [userData, sessionsData, countData] = await Promise.all([
          get_current_user(),
          get_chat_sessions({ is_archived: false, page_size: 4 }),
          get_notification_count()
        ]);
        setUser(userData);
        setChatSessions(sessionsData.items);
        setUnreadCount(countData.unread_count);
      } catch (e) {
        console.error(e);
      }
    };
    loadData();
  }, []);

  const handleNotificationClick = async () => {
    if (!isNotificationOpen) {
      try {
        const data = await get_notifications({ page_size: 10 });
        setNotifications(data.items);
      } catch (e) {
        console.error(e);
      }
    }
    setIsNotificationOpen(!isNotificationOpen);
  };

  const handleNewChat = async () => {
    if (!chatInput.trim()) return;
    setLoading(true);
    try {
      const { create_chat_session } = await import('../api-client');
      const session = await create_chat_session({ title: chatInput });
      navigate(`/chat/${session.id}`);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleNewChat();
    }
  };

  const projects = [
    { id: '1', name: 'Technology Reinv…' },
    { id: '2', name: 'Technology Reinventi…' },
    { id: '3', name: 'Technology Reinventi…' }
  ];

  const hasInput = chatInput.trim().length > 0;

  return (
    <div className="home-container">
      <div className="bg-decorations">
        <div className="bg-ellipse bg-ellipse-1" />
        <div className="bg-ellipse bg-ellipse-2" />
        <div className="bg-ellipse bg-ellipse-3" />
        <div className="bg-ellipse bg-ellipse-4" />
        <div className="bg-ellipse bg-ellipse-5" />
        <div className="bg-ellipse bg-ellipse-6" />
      </div>
      <div className="top-bar">
        <div className="logo-section">
          <div className="logo-icon" />
          <span className="logo-text"><span>RE</span><span>INVENTION.AI</span></span>
        </div>
        <div className="top-actions">
          <button className="icon-btn" aria-label="Search">
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" />
          </button>
          <button className="icon-btn" aria-label="Toggle theme">
            <img src={`${BASE}/icons/moon-01.svg`} alt="theme" />
          </button>
          <button className="icon-btn" onClick={handleNotificationClick} aria-label="Notifications" style={{ position: 'relative' }}>
            <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" />
            {unreadCount > 0 && <span className="notification-dot" />}
            {isNotificationOpen && (
              <div className="notification-dropdown">
                <div className="notification-header">
                  <span className="notification-title">Notifications</span>
                  <span className="notification-count">{unreadCount} unread</span>
                </div>
                {notifications.length === 0 ? (
                  <div className="notification-empty">No notifications</div>
                ) : (
                  <div className="notification-list">
                    {notifications.map(n => (
                      <div key={n.id} className={`notification-item ${!n.is_read ? 'unread' : ''}`}>
                        <div className="notification-icon">
                          <img src={`${BASE}/icons/bell-01.svg`} alt="" style={{ width: 16, height: 16 }} />
                        </div>
                        <div className="notification-content">
                          <div className="notification-item-title">{n.title}</div>
                          <div className="notification-message">{n.message}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </button>
        </div>
      </div>
      <aside className="sidebar">
        <div className="sidebar-top">
          <button className="new-chat-btn" onClick={() => navigate('/chat/new')}>
            <div className="new-chat-icon">
              <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--gradient-brand)' }} />
            </div>
            <span className="new-chat-text">New Chat</span>
          </button>
        </div>
        <nav className="nav-section">
          <button className="nav-item" onClick={() => navigate('/dashboard')}>
            <div className="nav-icon-wrapper">
              <svg className="nav-icon" viewBox="0 0 22 22" fill="none">
                <path d="M3 8L11 2L19 8V18C19 19.1 18.1 20 17 20H5C3.9 20 3 19.1 3 18V8Z" stroke="#75787A" strokeWidth="1" fill="none"/>
                <path d="M9 20V12H13V20" stroke="#75787A" strokeWidth="1" fill="none"/>
              </svg>
            </div>
            <span className="nav-label">Dashboard</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/worklist')}>
            <div className="nav-icon-wrapper">
              <svg className="nav-icon" viewBox="0 0 22 22" fill="none">
                <rect x="4" y="4" width="15" height="16" rx="2" stroke="#75787A" strokeWidth="1" fill="none"/>
                <path d="M7 2V6" stroke="#75787A" strokeWidth="1"/>
                <path d="M15 2V6" stroke="#75787A" strokeWidth="1"/>
                <path d="M8 11H14" stroke="#75787A" strokeWidth="1"/>
                <path d="M8 15H11" stroke="#75787A" strokeWidth="1"/>
              </svg>
            </div>
            <span className="nav-label">Worklist</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/marketplace')}>
            <div className="nav-icon-wrapper">
              <svg className="nav-icon" viewBox="0 0 22 22" fill="none">
                <rect x="3" y="3" width="6" height="6" rx="1" stroke="#75787A" strokeWidth="1" fill="none"/>
                <rect x="13" y="3" width="6" height="6" rx="1" stroke="#75787A" strokeWidth="1" fill="none"/>
                <rect x="3" y="13" width="6" height="6" rx="1" stroke="#75787A" strokeWidth="1" fill="none"/>
                <rect x="13" y="13" width="6" height="6" rx="1" stroke="#75787A" strokeWidth="1" fill="none"/>
              </svg>
            </div>
            <span className="nav-label">Marketplace</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/projects')}>
            <div className="nav-icon-wrapper">
              <svg className="nav-icon" viewBox="0 0 22 22" fill="none">
                <path d="M2 7L11 2L20 7V15L11 20L2 15V7Z" stroke="#75787A" strokeWidth="1" fill="none"/>
                <path d="M11 12L20 7" stroke="#75787A" strokeWidth="1"/>
                <path d="M11 12L2 7" stroke="#75787A" strokeWidth="1"/>
                <path d="M11 12V20" stroke="#75787A" strokeWidth="1"/>
              </svg>
            </div>
            <span className="nav-label">Projects</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/favorites')}>
            <div className="nav-icon-wrapper">
              <svg className="nav-icon" viewBox="0 0 22 22" fill="none">
                <path d="M6 3H16C17.1 3 18 3.9 18 5V19L12 15L6 19V5C6 3.9 6.9 3 8 3Z" stroke="#75787A" strokeWidth="1" fill="none"/>
              </svg>
            </div>
            <span className="nav-label">Favorites</span>
          </button>
        </nav>
        <div className="sidebar-middle">
          <div className="sidebar-scroll">
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
                <span className="section-title">Projects</span>
                <svg className={`section-chevron ${projectsExpanded ? 'expanded' : ''}`} viewBox="0 0 14 14" fill="none">
                  <path d="M4 5L7 8L10 5" stroke="#1B203C" strokeWidth="1"/>
                </svg>
              </button>
              {projectsExpanded && (
                <div className="section-list">
                  <button className="section-item" onClick={() => navigate('/projects/new')}>
                    <svg className="section-item-icon" viewBox="0 0 18 18" fill="none">
                      <rect x="2" y="2" width="14" height="14" rx="2" stroke="#75787A" strokeWidth="1" fill="none"/>
                      <path d="M9 6V12M6 9H12" stroke="#75787A" strokeWidth="1"/>
                    </svg>
                    <span className="section-item-text">Create Project</span>
                  </button>
                  {projects.map(p => (
                    <button key={p.id} className="section-item" onClick={() => navigate(`/projects/${p.id}`)}>
                      <svg className="section-item-icon" viewBox="0 0 18 18" fill="none">
                        <path d="M2 5L9 2L16 5V13L9 16L2 13V5Z" stroke="#75787A" strokeWidth="1" fill="none"/>
                        <path d="M9 9L16 5M9 9L2 5M9 9V16" stroke="#75787A" strokeWidth="1"/>
                      </svg>
                      <span className="section-item-text">{p.name}</span>
                      <svg className="section-item-chevron" viewBox="0 0 14 14" fill="none">
                        <path d="M4 5L7 8L10 5" stroke="#75787A" strokeWidth="1"/>
                      </svg>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
                <span className="section-title">Recent Chats</span>
                <svg className={`section-chevron ${chatsExpanded ? 'expanded' : ''}`} viewBox="0 0 14 14" fill="none">
                  <path d="M4 5L7 8L10 5" stroke="#1B203C" strokeWidth="1"/>
                </svg>
              </button>
              {chatsExpanded && (
                <div className="section-list">
                  <button className="section-item" onClick={() => navigate('/chat/new')}>
                    <svg className="section-item-icon" viewBox="0 0 18 18" fill="none">
                      <rect x="2" y="2" width="14" height="14" rx="7" stroke="#75787A" strokeWidth="1" fill="none"/>
                      <path d="M9 6V12M6 9H12" stroke="#75787A" strokeWidth="1"/>
                    </svg>
                    <span className="section-item-text">Start new chat</span>
                  </button>
                  {chatSessions.slice(0, 3).map(s => (
                    <button key={s.id} className="section-item" onClick={() => navigate(`/chat/${s.id}`)}>
                      <svg className="section-item-icon" viewBox="0 0 18 18" fill="none">
                        <rect x="2" y="2" width="14" height="14" rx="7" stroke="#75787A" strokeWidth="1" fill="none"/>
                      </svg>
                      <span className="section-item-text">{s.title || 'Technology Reinventi…'}</span>
                    </button>
                  ))}
                  {chatSessions.length === 0 && (
                    <>
                      <button className="section-item" onClick={() => navigate('/chat/1')}>
                        <svg className="section-item-icon" viewBox="0 0 18 18" fill="none">
                          <rect x="2" y="2" width="14" height="14" rx="7" stroke="#75787A" strokeWidth="1" fill="none"/>
                        </svg>
                        <span className="section-item-text">Technology Reinventi…</span>
                      </button>
                      <button className="section-item" onClick={() => navigate('/chat/2')}>
                        <svg className="section-item-icon" viewBox="0 0 18 18" fill="none">
                          <rect x="2" y="2" width="14" height="14" rx="7" stroke="#75787A" strokeWidth="1" fill="none"/>
                        </svg>
                        <span className="section-item-text">Technology Reinventi…</span>
                      </button>
                      <button className="section-item" onClick={() => navigate('/chat/3')}>
                        <svg className="section-item-icon" viewBox="0 0 18 18" fill="none">
                          <rect x="2" y="2" width="14" height="14" rx="7" stroke="#75787A" strokeWidth="1" fill="none"/>
                        </svg>
                        <span className="section-item-text">Technology Reinventi…</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="section-header" onClick={() => navigate('/archives')}>
                <span className="section-title">Archives</span>
                <svg className="section-chevron" viewBox="0 0 14 14" fill="none" style={{ transform: 'rotate(-90deg)' }}>
                  <path d="M4 5L7 8L10 5" stroke="#1B203C" strokeWidth="1"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar-wrapper">
              <div className="user-avatar" style={{ background: 'var(--color-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 500, color: 'var(--color-dark-surface)' }}>
                {user?.name?.charAt(0) || 'M'}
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
      <main className="main-content">
        <div className="decorative-orbs">
          <div className="orb-glow" />
          <div className="orb-inner-2" />
          <div className="orb-inner-1" />
          <div className="orb-outer" />
          <div className="orb-bubbles">
            <div className="bubble bubble-1" />
            <div className="bubble bubble-2" />
            <div className="bubble bubble-3" />
            <div className="bubble bubble-4" />
            <div className="bubble bubble-ring-1" />
            <div className="bubble bubble-ring-2" />
            <div className="bubble bubble-dot" />
          </div>
          <div className="small-dot" />
        </div>
        <section className="hero-section">
          <div className="hero-title-section">
            <h1 className="hero-title">Reinvent </h1>
            <p className="hero-subtitle">What's Next.</p>
            <button className="library-link">
              <span className="library-text">Library</span>
              <span className="library-arrow" />
            </button>
          </div>
          <div className="feature-cards">
            <div className="feature-card">
              <div className="feature-icon">
                <svg width="31" height="29" viewBox="0 0 31 29" fill="none">
                  <path d="M4 10L15.5 4L27 10V19L15.5 25L4 19V10Z" stroke="url(#grad1)" strokeWidth="2" fill="none"/>
                  <path d="M15.5 14L27 10M15.5 14L4 10M15.5 14V25" stroke="url(#grad1)" strokeWidth="2"/>
                  <defs><linearGradient id="grad1" x1="4" y1="4" x2="27" y2="25"><stop stopColor="#46AFB8"/><stop offset="1" stopColor="#D9A439"/></linearGradient></defs>
                </svg>
              </div>
              <p className="feature-text">Identify the <strong>next best move for your client and account​</strong></p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <svg width="31" height="31" viewBox="0 0 31 31" fill="none">
                  <path d="M15.5 3L18.5 12H27.5L20.5 18L23.5 27L15.5 21L7.5 27L10.5 18L3.5 12H12.5L15.5 3Z" stroke="url(#grad2)" strokeWidth="2" fill="none"/>
                  <defs><linearGradient id="grad2" x1="3.5" y1="3" x2="27.5" y2="27"><stop stopColor="#46AFB8"/><stop offset="1" stopColor="#D9A439"/></linearGradient></defs>
                </svg>
              </div>
              <p className="feature-text">Surface <strong>white-space and growth opportunities </strong></p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <svg width="31" height="29" viewBox="0 0 31 29" fill="none">
                  <path d="M4 10L15.5 4L27 10V19L15.5 25L4 19V10Z" stroke="url(#grad3)" strokeWidth="2" fill="none"/>
                  <path d="M15.5 14L27 10M15.5 14L4 10M15.5 14V25" stroke="url(#grad3)" strokeWidth="2"/>
                  <defs><linearGradient id="grad3" x1="4" y1="4" x2="27" y2="25"><stop stopColor="#46AFB8"/><stop offset="1" stopColor="#D9A439"/></linearGradient></defs>
                </svg>
              </div>
              <p className="feature-text">Identify <strong>next-wave reinvention opportunities</strong> in client processes </p>
            </div>
          </div>
          <div className="carousel-dots">
            <div className="carousel-dot active" />
            <div className="carousel-dot" />
            <div className="carousel-dot" />
          </div>
          <div className={`chat-box ${hasInput ? 'chat-box-active' : ''}`}>
            <div className="chat-input-wrapper">
              <textarea
                className="chat-input chat-input-multiline"
                placeholder="Ask anything..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={hasInput ? 2 : 1}
              />
            </div>
            <div className="chat-actions">
              <div className="chat-left-actions">
                <button className="chat-dropdown">
                  <span>Agent</span>
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ transform: 'rotate(-3deg)' }}>
                    <path d="M3 4.5L6 7.5L9 4.5" stroke="#74777A" strokeWidth="1"/>
                  </svg>
                </button>
                <button className="chat-dropdown">
                  <span>Auto</span>
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M3 4.5L6 7.5L9 4.5" stroke="#74777A" strokeWidth="1"/>
                  </svg>
                </button>
              </div>
              <div className="chat-right-actions">
                <div className="add-btn-wrapper">
                  <button 
                    className={`chat-action-btn ${isAddMenuOpen ? 'chat-action-btn-active' : ''}`} 
                    onClick={() => setIsAddMenuOpen(!isAddMenuOpen)} 
                    aria-label="Add"
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M8 3V13M3 8H13" stroke={isAddMenuOpen ? '#1D163D' : '#74777A'} strokeWidth="1"/>
                    </svg>
                  </button>
                  {isAddMenuOpen && (
                    <div className="quick-add-menu-positioned">
                      <div className="quick-add-menu-arrow" />
                      <div className="quick-add-menu">
                        <div className="quick-add-section">
                          <button className="quick-add-item" onClick={() => { setIsAddMenuOpen(false); }}>
                            <img src={`${BASE}/icons/paperclip.svg`} alt="" style={{ width: 20, height: 20 }} />
                            <span className="quick-add-item-text">Add files or photos</span>
                          </button>
                          <button className="quick-add-item quick-add-item-with-chevron" onClick={() => { setIsAddMenuOpen(false); }}>
                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                              <path d="M3 6L10 3L17 6V14L10 17L3 14V6Z" stroke="#74777A" strokeWidth="1" fill="none"/>
                            </svg>
                            <span className="quick-add-item-text">Add to project</span>
                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" style={{ marginLeft: 'auto', transform: 'rotate(-90deg)' }}>
                              <path d="M6 8L10 12L14 8" stroke="#74777A" strokeWidth="1"/>
                            </svg>
                          </button>
                        </div>
                        <div className="quick-add-divider" />
                        <div className="quick-add-section">
                          <button className="quick-add-item quick-add-item-highlight" onClick={() => { setIsAddMenuOpen(false); navigate('/agents/new/identity'); }}>
                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                              <rect x="4" y="1" width="12" height="9" rx="5" stroke="#1D163D" strokeWidth="1" fill="none"/>
                              <rect x="2" y="12" width="16" height="7" rx="5" stroke="#1D163D" strokeWidth="1" fill="none"/>
                              <rect x="7" y="5" width="2" height="2" rx="1" fill="#1D163D"/>
                              <rect x="11" y="5" width="2" height="2" rx="1" fill="#1D163D"/>
                            </svg>
                            <span className="quick-add-item-text quick-add-item-text-dark">Create an Agent</span>
                          </button>
                          <button className="quick-add-item" onClick={() => { setIsAddMenuOpen(false); }}>
                            <img src={`${BASE}/icons/route.svg`} alt="" style={{ width: 20, height: 20, transform: 'rotate(180deg)' }} />
                            <span className="quick-add-item-text quick-add-item-text-muted">Add Connectors</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                <button 
                  className={`chat-action-btn ${hasInput ? 'chat-action-btn-send' : ''}`} 
                  onClick={handleNewChat} 
                  disabled={loading} 
                  aria-label="Send"
                >
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M6 10V2M6 2L2 6M6 2L10 6" stroke={hasInput ? '#FFFFFF' : '#74777A'} strokeWidth="1"/>
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </section>
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </main>
    </div>
  );
}