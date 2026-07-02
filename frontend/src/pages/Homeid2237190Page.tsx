import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_current_user, get_chat_sessions, get_notification_count, BASE } from '../api-client';
import type { UserResponse, ChatSessionResponse } from '../types';
const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [chatSessions, setChatSessions] = useState<ChatSessionResponse[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false);
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [chatInput, setChatInput] = useState('');
  useEffect(() => {
    const loadData = async () => {
      try {
        const [userData, sessionsData, countData] = await Promise.all([
          get_current_user(),
          get_chat_sessions({ page_size: 4, is_archived: false }),
          get_notification_count()
        ]);
        setUser(userData);
        setChatSessions(sessionsData.items || []);
        setUnreadCount(countData.unread_count || 0);
      } catch (e) {
        console.error(e);
      }
    };
    loadData();
  }, []);
  const handleCreateAgent = () => {
    setIsAddMenuOpen(false);
    navigate('/agents/new/identity');
  };
  const handleAddFiles = () => {
    setIsAddMenuOpen(false);
  };
  const handleAddToProject = () => {
    setIsAddMenuOpen(false);
  };
  const handleAddConnectors = () => {
    setIsAddMenuOpen(false);
  };
  const hasInput = chatInput.trim().length > 0;
  return (
    <div className="home-container">
      <svg style={{ position: 'absolute', width: 0, height: 0 }}>
        <defs>
          <linearGradient id="iconGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#46AFB8" />
            <stop offset="100%" stopColor="#D9A439" />
          </linearGradient>
          <linearGradient id="borderGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#46AFB8" />
            <stop offset="100%" stopColor="#D9A439" />
          </linearGradient>
        </defs>
      </svg>
      <div className="bg-decorations">
        <div className="bg-ellipse bg-ellipse-1" />
        <div className="bg-ellipse bg-ellipse-2" />
        <div className="bg-ellipse bg-ellipse-3" />
        <div className="bg-ellipse bg-ellipse-4" />
        <div className="bg-ellipse bg-ellipse-5" />
        <div className="bg-ellipse bg-ellipse-6" />
      </div>
      <header className="top-header">
        <div className="logo-section">
          <div className="logo-icon" />
          <span className="logo-text"><span>RE</span><span>INVENTION.AI</span></span>
        </div>
        <div className="header-actions">
          <button className="header-btn" title="Search">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#808283" strokeWidth="1">
              <circle cx="9" cy="9" r="6" /><path d="M13.5 13.5L17 17" />
            </svg>
          </button>
          <button className="header-btn" title="Theme">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#808283" strokeWidth="1">
              <path d="M17 10.5A7 7 0 1 1 9.5 3a5.5 5.5 0 0 0 7.5 7.5Z" />
            </svg>
          </button>
          <button className="header-btn" title="Notifications">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#808283" strokeWidth="1">
              <path d="M15 7a5 5 0 0 0-10 0c0 5-2 6-2 6h14s-2-1-2-6ZM11.7 17a2 2 0 0 1-3.4 0" />
            </svg>
            {unreadCount > 0 && <span className="notification-dot" />}
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <button className="new-chat-btn" onClick={() => navigate('/')}>
            <div className="new-chat-icon">
              <img src={`${BASE}/icons/ai-starters.svg`} alt="AI" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
            </div>
            <span className="new-chat-text">New Chat</span>
          </button>
        </div>
        <nav className="sidebar-nav">
          <button className="nav-item" onClick={() => navigate('/dashboard')}>
            <span className="nav-icon">
              <svg viewBox="0 0 22 22"><rect x="3" y="3" width="6" height="8" rx="1" /><rect x="13" y="3" width="6" height="5" rx="1" /><rect x="3" y="14" width="6" height="5" rx="1" /><rect x="13" y="11" width="6" height="8" rx="1" /></svg>
            </span>
            <span className="nav-text">Dashboard</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/worklist')}>
            <span className="nav-icon">
              <svg viewBox="0 0 22 22"><rect x="4" y="4" width="14" height="14" rx="2" /><path d="M8 11h6M8 8h3" /></svg>
            </span>
            <span className="nav-text">Worklist</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/marketplace')}>
            <span className="nav-icon">
              <svg viewBox="0 0 22 22"><rect x="3" y="3" width="6" height="6" rx="1" /><rect x="13" y="3" width="6" height="6" rx="1" /><rect x="3" y="13" width="6" height="6" rx="1" /><rect x="13" y="13" width="6" height="6" rx="1" /></svg>
            </span>
            <span className="nav-text">Marketplace</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/projects')}>
            <span className="nav-icon">
              <svg viewBox="0 0 22 22"><path d="M3 7l8-4 8 4v9l-8 4-8-4V7z" /><path d="M11 11v6M3 7l8 4 8-4" /></svg>
            </span>
            <span className="nav-text">Projects</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/favorites')}>
            <span className="nav-icon">
              <svg viewBox="0 0 22 22"><path d="M6 3h10a2 2 0 012 2v14l-7-4-7 4V5a2 2 0 012-2z" /></svg>
            </span>
            <span className="nav-text">Favorites</span>
          </button>
        </nav>
        <div className="sidebar-middle">
          <div className="divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span className="section-title">Projects</span>
              <span className="section-chevron">
                <svg viewBox="0 0 14 14" style={{ transform: projectsExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}><path d="M4 5l3 3 3-3" stroke="#1B203C" fill="none" /></svg>
              </span>
            </button>
            {projectsExpanded && (
              <div className="section-list">
                <button className="section-item">
                  <span className="section-item-icon">
                    <svg viewBox="0 0 18 18"><rect x="2" y="2" width="14" height="14" rx="2" /><path d="M6 9h6M9 6v6" /></svg>
                  </span>
                  <span className="section-item-text">Create Project</span>
                </button>
                <button className="section-item" onClick={() => navigate('/projects')}>
                  <span className="section-item-icon">
                    <svg viewBox="0 0 18 18"><rect x="2" y="2" width="14" height="14" rx="2" /></svg>
                  </span>
                  <span className="section-item-text">Technology Reinv…</span>
                </button>
                <button className="section-item" onClick={() => navigate('/projects')}>
                  <span className="section-item-icon">
                    <svg viewBox="0 0 18 18"><rect x="2" y="2" width="14" height="14" rx="2" /></svg>
                  </span>
                  <span className="section-item-text">Technology Reinventi…</span>
                </button>
                <button className="section-item" onClick={() => navigate('/projects')}>
                  <span className="section-item-icon">
                    <svg viewBox="0 0 18 18"><rect x="2" y="2" width="14" height="14" rx="2" /></svg>
                  </span>
                  <span className="section-item-text">Technology Reinventi…</span>
                </button>
              </div>
            )}
          </div>
          <div className="divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span className="section-title">Recent Chats</span>
              <span className="section-chevron">
                <svg viewBox="0 0 14 14" style={{ transform: chatsExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}><path d="M4 5l3 3 3-3" stroke="#1B203C" fill="none" /></svg>
              </span>
            </button>
            {chatsExpanded && (
              <div className="section-list">
                <button className="section-item">
                  <span className="section-item-icon">
                    <svg viewBox="0 0 18 18"><rect x="2" y="2" width="14" height="14" rx="7" /><path d="M6 9h6M9 6v6" /></svg>
                  </span>
                  <span className="section-item-text">Start new chat</span>
                </button>
                {chatSessions.slice(0, 3).map((session) => (
                  <button key={session.id} className="section-item" onClick={() => navigate(`/chat/${session.id}`)}>
                    <span className="section-item-icon">
                      <svg viewBox="0 0 18 18"><rect x="2" y="2" width="14" height="14" rx="7" /></svg>
                    </span>
                    <span className="section-item-text">{session.title || 'Untitled Chat'}</span>
                  </button>
                ))}
                {chatSessions.length === 0 && (
                  <>
                    <button className="section-item"><span className="section-item-icon"><svg viewBox="0 0 18 18"><rect x="2" y="2" width="14" height="14" rx="7" /></svg></span><span className="section-item-text">Technology Reinventi…</span></button>
                    <button className="section-item"><span className="section-item-icon"><svg viewBox="0 0 18 18"><rect x="2" y="2" width="14" height="14" rx="7" /></svg></span><span className="section-item-text">Technology Reinventi…</span></button>
                    <button className="section-item"><span className="section-item-icon"><svg viewBox="0 0 18 18"><rect x="2" y="2" width="14" height="14" rx="7" /></svg></span><span className="section-item-text">Technology Reinventi…</span></button>
                  </>
                )}
              </div>
            )}
          </div>
          <div className="divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => navigate('/archives')}>
              <span className="section-title">Archives</span>
              <span className="section-chevron">
                <svg viewBox="0 0 14 14"><path d="M5 4l3 3 3-3" stroke="#1B203C" fill="none" transform="rotate(-90 7 7)" /></svg>
              </span>
            </button>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar-wrapper">
              <div className="user-avatar" style={{ background: '#F3F5F7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, color: '#75787A' }}>
                {user?.name?.charAt(0) || 'M'}
              </div>
              <span className="online-indicator" />
            </div>
            <div className="user-info">
              <span className="user-name">{user?.name || 'Matthew Hogger'}</span>
              <span className="user-role">{user?.role || 'Solution Architect'}</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="hero-section">
          <div className="hero-header">
            <span className="hero-title">Reinvent </span>
            <span className="hero-subtitle">What's Next.</span>
            <button className="library-link">
              <span>Library</span>
              <span className="library-link-arrow" />
            </button>
          </div>
          <div className="feature-cards">
            <div className="feature-card">
              <span className="feature-icon">
                <svg viewBox="0 0 31 29" stroke="url(#iconGradient)" strokeWidth="2" fill="none">
                  <circle cx="8" cy="8" r="4" /><circle cx="23" cy="8" r="4" /><circle cx="15" cy="21" r="4" /><path d="M10 11l3 7M21 11l-3 7" />
                </svg>
              </span>
              <span className="feature-text">Identify the next best <strong>move for your client and account</strong>​</span>
            </div>
            <div className="feature-card">
              <span className="feature-icon">
                <svg viewBox="0 0 31 31" stroke="url(#iconGradient)" strokeWidth="2" fill="none">
                  <path d="M15 3l3 9h9l-7 5 3 9-8-6-8 6 3-9-7-5h9l3-9z" />
                </svg>
              </span>
              <span className="feature-text">Surface <strong>white-space and growth opportunities</strong> </span>
            </div>
            <div className="feature-card">
              <span className="feature-icon">
                <svg viewBox="0 0 31 29" stroke="url(#iconGradient)" strokeWidth="2" fill="none">
                  <circle cx="8" cy="8" r="4" /><circle cx="23" cy="8" r="4" /><circle cx="15" cy="21" r="4" /><path d="M10 11l3 7M21 11l-3 7" />
                </svg>
              </span>
              <span className="feature-text">Identify next-wave <strong>reinvention opportunities in client processes</strong> </span>
            </div>
          </div>
          <div className="carousel-dots">
            <span className="carousel-dot active" />
            <span className="carousel-dot" />
            <span className="carousel-dot" />
          </div>
          <div className="chat-input-wrapper">
            <div className={`chat-box ${hasInput ? 'chat-box-active' : ''}`}>
              <div className="chat-box-top">
                {hasInput ? (
                  <textarea
                    className="chat-textarea"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask anything..."
                  />
                ) : (
                  <input
                    type="text"
                    className="chat-input-field"
                    placeholder="Ask anything..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                  />
                )}
              </div>
              <div className="chat-box-bottom">
                <div className="chat-left">
                  <button className="chat-tag">
                    <span>Agent</span>
                    <svg viewBox="0 0 12 12" style={{ transform: 'rotate(-3deg)' }}><path d="M3 4.5l3 3 3-3" stroke="currentColor" fill="none" /></svg>
                  </button>
                  <button className="chat-tag">
                    <span>Auto</span>
                    <svg viewBox="0 0 12 12" style={{ transform: 'rotate(-3deg)' }}><path d="M3 4.5l3 3 3-3" stroke="currentColor" fill="none" /></svg>
                  </button>
                </div>
                <div className="chat-right">
                  <div className="add-menu-wrapper">
                    <button 
                      className={`chat-action-btn ${isAddMenuOpen ? 'chat-action-btn-active' : ''}`} 
                      onClick={() => setIsAddMenuOpen(!isAddMenuOpen)} 
                      title="Add"
                    >
                      <svg viewBox="0 0 16 16"><path d="M8 3v10M3 8h10" stroke="currentColor" fill="none" strokeWidth="1" /></svg>
                    </button>
                    {isAddMenuOpen && (
                      <div className="quick-add-menu">
                        <div className="quick-add-menu-inner">
                          <div className="quick-add-section">
                            <button className="quick-add-item" onClick={handleAddFiles}>
                              <span className="quick-add-icon">
                                <img src={`${BASE}/icons/paperclip.svg`} alt="paperclip" style={{ width: 20, height: 20 }} onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                              </span>
                              <span className="quick-add-text">Add files or photos</span>
                            </button>
                            <button className="quick-add-item quick-add-item-with-chevron" onClick={handleAddToProject}>
                              <span className="quick-add-icon">
                                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                                  <path d="M2 6V16C2 17.1046 2.89543 18 4 18H16" stroke="#74777A" strokeWidth="1" fill="none"/>
                                  <rect x="4" y="2" width="14" height="12" rx="2" stroke="#74777A" strokeWidth="1" fill="none"/>
                                </svg>
                              </span>
                              <span className="quick-add-text">Add to project</span>
                              <span className="quick-add-chevron">
                                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" style={{ transform: 'rotate(-90deg)' }}><path d="M6 8l4 4 4-4" stroke="#74777A" strokeWidth="1" fill="none"/></svg>
                              </span>
                            </button>
                          </div>
                          <div className="quick-add-divider" />
                          <div className="quick-add-section">
                            <button className="quick-add-item quick-add-item-highlight" onClick={handleCreateAgent}>
                              <span className="quick-add-icon">
                                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                                  <rect x="4" y="1" width="12" height="9" rx="5" stroke="#1D163D" strokeWidth="1" fill="none"/>
                                  <rect x="2" y="12" width="16" height="7" rx="5" stroke="#1D163D" strokeWidth="1" fill="none"/>
                                  <rect x="7" y="5" width="2" height="2" rx="1" fill="#1D163D"/>
                                  <rect x="11" y="5" width="2" height="2" rx="1" fill="#1D163D"/>
                                </svg>
                              </span>
                              <span className="quick-add-text quick-add-text-dark">Create an Agent</span>
                            </button>
                            <button className="quick-add-item" onClick={handleAddConnectors}>
                              <span className="quick-add-icon">
                                <img src={`${BASE}/icons/route.svg`} alt="route" style={{ width: 20, height: 20, transform: 'rotate(-180deg)' }} onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                              </span>
                              <span className="quick-add-text quick-add-text-muted">Add Connectors</span>
                            </button>
                          </div>
                        </div>
                        <div className="quick-add-arrow" />
                      </div>
                    )}
                  </div>
                  <button 
                    className={`chat-action-btn ${hasInput ? 'chat-action-btn-send' : ''}`} 
                    title="Send"
                  >
                    <svg viewBox="0 0 16 16"><path d="M8 14V2M8 2l-4 4M8 2l4 4" stroke="currentColor" fill="none" strokeWidth="1" /></svg>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </main>
    </div>
  );
};
export default HomePage;