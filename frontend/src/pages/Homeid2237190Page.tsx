import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_current_user, get_chat_sessions, get_notification_count } from '../api-client';
import type { User, ChatSession } from '../types';
export default function Homeid2237190Page() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [recentChats, setRecentChats] = useState<ChatSession[]>([]);
  const [notificationCount, setNotificationCount] = useState(0);
  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false);
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [chatInput, setChatInput] = useState('');
  useEffect(() => {
    const loadData = async () => {
      try {
        const userData = await get_current_user();
        setUser(userData);
      } catch { setUser({ id: '1', name: 'Matthew Hogger', email: 'matthew@accenture.com', role: 'Solution Architect' }); }
      try {
        const chatsData = await get_chat_sessions({ is_archived: false });
        setRecentChats(chatsData.items.slice(0, 4));
      } catch { setRecentChats([]); }
      try {
        const countData = await get_notification_count();
        setNotificationCount(countData.count);
      } catch { setNotificationCount(1); }
    };
    loadData();
  }, []);
  const handleNewChat = () => { navigate('/chat/new'); };
  const handleNavClick = (path: string) => { navigate(path); };
  const handleAddMenuToggle = () => { setIsAddMenuOpen(!isAddMenuOpen); };
  const handleAddMenuClose = () => { setIsAddMenuOpen(false); };
  const handleCreateAgent = () => { handleAddMenuClose(); navigate('/agents/new/identity'); };
  const hasPrompt = chatInput.trim().length > 0;
  return (
    <div className="home-container">
      <div className="bg-ellipse bg-ellipse-1" />
      <div className="bg-ellipse bg-ellipse-2" />
      <div className="bg-ellipse bg-ellipse-3" />
      <div className="bg-ellipse bg-ellipse-4" />
      <div className="bg-ellipse bg-ellipse-5" />
      <div className="bg-ellipse bg-ellipse-6" />
      <header className="topbar">
        <div className="logo-section">
          <div className="logo-icon"><div className="logo-icon-inner" /></div>
          <span className="logo-text"><span>RE</span>INVENTION.AI</span>
        </div>
        <div className="topbar-actions">
          <button className="icon-btn" aria-label="Search"><img src={`${BASE}/icons/search-lg.svg`} alt="search" /></button>
          <button className="icon-btn" aria-label="Theme"><img src={`${BASE}/icons/moon-01.svg`} alt="theme" /></button>
          <button className="icon-btn" aria-label="Notifications">
            <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" />
            {notificationCount > 0 && <span className="notification-dot" />}
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <button className="new-chat-btn" onClick={handleNewChat}>
            <div className="new-chat-icon"><img src={`${BASE}/icons/ai-starters.svg`} alt="" /></div>
            <span className="new-chat-text">New Chat</span>
          </button>
        </div>
        <nav className="sidebar-nav">
          <button className="nav-item" onClick={() => handleNavClick('/dashboard')}>
            <div className="nav-icon-wrap"><img className="nav-icon" src={`${BASE}/icons/dashboard.svg`} alt="" /></div>
            <span className="nav-text">Dashboard</span>
          </button>
          <button className="nav-item" onClick={() => handleNavClick('/worklist')}>
            <div className="nav-icon-wrap"><img className="nav-icon" src={`${BASE}/icons/worklist.svg`} alt="" /></div>
            <span className="nav-text">Worklist</span>
          </button>
          <button className="nav-item" onClick={() => handleNavClick('/marketplace')}>
            <div className="nav-icon-wrap"><img className="nav-icon" src={`${BASE}/icons/marketplace.svg`} alt="" /></div>
            <span className="nav-text">Marketplace</span>
          </button>
          <button className="nav-item" onClick={() => handleNavClick('/projects')}>
            <div className="nav-icon-wrap"><img className="nav-icon" src={`${BASE}/icons/projects.svg`} alt="" /></div>
            <span className="nav-text">Projects</span>
          </button>
          <button className="nav-item" onClick={() => handleNavClick('/favorites')}>
            <div className="nav-icon-wrap"><img className="nav-icon" src={`${BASE}/icons/bookmark.svg`} alt="" /></div>
            <span className="nav-text">Favorites</span>
          </button>
        </nav>
        <div className="sidebar-middle">
          <div className="section-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span className="section-title">Projects</span>
              <img className="section-chevron" src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ transform: projectsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </button>
            {projectsExpanded && (
              <div className="section-list">
                <button className="section-item" onClick={() => handleNavClick('/projects/new')}>
                  <img className="section-item-icon" src={`${BASE}/icons/plus-folder.svg`} alt="" />
                  <span className="section-item-text">Create Project</span>
                </button>
                <button className="section-item">
                  <img className="section-item-icon" src={`${BASE}/icons/folder.svg`} alt="" />
                  <span className="section-item-text">Technology Reinv…</span>
                  <img className="section-item-chevron" src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ transform: 'rotate(180deg)' }} />
                </button>
                <button className="section-item">
                  <img className="section-item-icon" src={`${BASE}/icons/folder.svg`} alt="" />
                  <span className="section-item-text">Technology Reinventi…</span>
                </button>
                <button className="section-item">
                  <img className="section-item-icon" src={`${BASE}/icons/folder.svg`} alt="" />
                  <span className="section-item-text">Technology Reinventi…</span>
                </button>
              </div>
            )}
          </div>
          <div className="section-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span className="section-title">Recent Chats</span>
              <img className="section-chevron" src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ transform: chatsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </button>
            {chatsExpanded && (
              <div className="section-list">
                <button className="section-item" onClick={handleNewChat}>
                  <img className="section-item-icon" src={`${BASE}/icons/plus-chat.svg`} alt="" />
                  <span className="section-item-text">Start new chat</span>
                </button>
                {recentChats.length > 0 ? recentChats.map((chat) => (
                  <button key={chat.id} className="section-item" onClick={() => navigate(`/chat/${chat.id}`)}>
                    <img className="section-item-icon" src={`${BASE}/icons/chat.svg`} alt="" />
                    <span className="section-item-text">{chat.title}</span>
                  </button>
                )) : (
                  <>
                    <button className="section-item"><img className="section-item-icon" src={`${BASE}/icons/chat.svg`} alt="" /><span className="section-item-text">Technology Reinventi…</span></button>
                    <button className="section-item"><img className="section-item-icon" src={`${BASE}/icons/chat.svg`} alt="" /><span className="section-item-text">Technology Reinventi…</span></button>
                    <button className="section-item"><img className="section-item-icon" src={`${BASE}/icons/chat.svg`} alt="" /><span className="section-item-text">Technology Reinventi…</span></button>
                  </>
                )}
              </div>
            )}
          </div>
          <div className="section-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => handleNavClick('/archives')}>
              <span className="section-title">Archives</span>
              <img className="section-chevron" src={`${BASE}/icons/chevron-right.svg`} alt="" />
            </button>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar-wrap">
              <img className="user-avatar" src={`${BASE}/icons/avatar.svg`} alt="User avatar" />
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
        <div className="hero-section">
          <div className="hero-title-wrap">
            <h1 className="hero-title">Reinvent </h1>
          </div>
          <p className="hero-subtitle">What's Next.</p>
          <button className="library-link">
            <span className="library-link-text">Library</span>
            <span className="library-link-arrow" />
          </button>
          <div className="feature-cards">
            <div className="feature-card">
              <img className="feature-icon" src={`${BASE}/icons/dataflow-01.svg`} alt="" />
              <p className="feature-text">Identify the <strong>next best move for your client and account</strong>​</p>
            </div>
            <div className="feature-card">
              <img className="feature-icon" src={`${BASE}/icons/stars-01.svg`} alt="" />
              <p className="feature-text">Surface <strong>white-space and growth opportunities</strong> </p>
            </div>
            <div className="feature-card">
              <img className="feature-icon" src={`${BASE}/icons/dataflow-01.svg`} alt="" />
              <p className="feature-text">Identify <strong>next-wave reinvention opportunities</strong> in client processes </p>
            </div>
          </div>
          <div className="carousel-dots">
            <div className="carousel-dot active" />
            <div className="carousel-dot" />
            <div className="carousel-dot" />
          </div>
          <div className={`chat-box ${hasPrompt ? 'chat-box-active' : ''}`}>
            <div className="chat-input-wrap">
              <textarea
                className="chat-input"
                placeholder="Ask anything..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                rows={hasPrompt ? 2 : 1}
              />
            </div>
            <div className="chat-bottom">
              <div className="chat-left">
                <button className="chat-pill">
                  <span className="chat-pill-text">Agent</span>
                  <img className="chat-pill-chevron" src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ transform: 'rotate(-3deg)' }} />
                </button>
                <button className="chat-pill">
                  <span className="chat-pill-text">Auto</span>
                  <img className="chat-pill-chevron" src={`${BASE}/icons/chevron-down.svg`} alt="" />
                </button>
              </div>
              <div className="chat-right">
                <div className="chat-action-wrapper">
                  <button className={`chat-action-btn ${hasPrompt ? 'chat-action-btn-active' : ''}`} onClick={handleAddMenuToggle} aria-label="Add">
                    <img src={`${BASE}/icons/plus.svg`} alt="add" className={hasPrompt ? 'icon-dark' : ''} />
                  </button>
                  {isAddMenuOpen && (
                    <div className="add-menu">
                      <div className="add-menu-content">
                        <div className="add-menu-section">
                          <button className="add-menu-item" onClick={handleAddMenuClose}>
                            <img src={`${BASE}/icons/paperclip.svg`} alt="" style={{ width: '20px', height: '20px' }} />
                            <span className="add-menu-item-text">Add files or photos</span>
                          </button>
                          <button className="add-menu-item add-menu-item-with-chevron" onClick={handleAddMenuClose}>
                            <img src={`${BASE}/icons/folder-add.svg`} alt="" style={{ width: '20px', height: '20px' }} />
                            <span className="add-menu-item-text">Add to project</span>
                            <img src={`${BASE}/icons/chevron-down.svg`} alt="" className="add-menu-chevron" style={{ transform: 'rotate(-90deg)' }} />
                          </button>
                        </div>
                        <div className="add-menu-divider" />
                        <div className="add-menu-section">
                          <button className="add-menu-item add-menu-item-highlight" onClick={handleCreateAgent}>
                            <div className="agent-icon">
                              <div className="agent-icon-head" />
                              <div className="agent-icon-body" />
                              <div className="agent-icon-eye agent-icon-eye-left" />
                              <div className="agent-icon-eye agent-icon-eye-right" />
                            </div>
                            <span className="add-menu-item-text add-menu-item-text-dark">Create an Agent</span>
                          </button>
                          <button className="add-menu-item add-menu-item-disabled" onClick={handleAddMenuClose}>
                            <img src={`${BASE}/icons/route.svg`} alt="" style={{ width: '20px', height: '20px', transform: 'rotate(-180deg)' }} />
                            <span className="add-menu-item-text add-menu-item-text-muted">Add Connectors</span>
                          </button>
                        </div>
                      </div>
                      <div className="add-menu-arrow" />
                    </div>
                  )}
                </div>
                <button className={`chat-action-btn chat-send-btn ${hasPrompt ? 'chat-send-btn-active' : ''}`} aria-label="Send">
                  <div className={`arrow-icon ${hasPrompt ? 'arrow-icon-white' : ''}`} />
                </button>
              </div>
            </div>
          </div>
        </div>
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </main>
    </div>
  );
}