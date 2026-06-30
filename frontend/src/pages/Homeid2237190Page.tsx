import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, list_projects, list_chats, create_chat, get_notification_count } from '../api-client';
import type { ProjectResponse, ChatResponse } from '../types';

const HomePage = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [recentChats, setRecentChats] = useState<ChatResponse[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [projectsRes, chatsRes, notifCount] = await Promise.all([
          list_projects({ page_size: 5 }),
          list_chats({ is_archived: false, page_size: 5 }),
          get_notification_count(),
        ]);
        setProjects(projectsRes.items);
        setRecentChats(chatsRes.items);
        setUnreadCount(notifCount.unread_count);
      } catch (e) {
        console.error(e);
      }
    };
    loadData();
  }, []);

  const handleNewChat = () => {
    setChatInput('');
    inputRef.current?.focus();
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const chat = await create_chat({ initial_message: chatInput.trim() });
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="home-page">
      <div className="home-bg-effects">
        <div className="bg-ellipse bg-ellipse-1" />
        <div className="bg-ellipse bg-ellipse-2" />
        <div className="bg-ellipse bg-ellipse-3" />
        <div className="bg-ellipse bg-ellipse-4" />
        <div className="bg-ellipse bg-ellipse-5" />
        <div className="bg-ellipse bg-ellipse-6" />
      </div>
      <div className="decorative-bubbles">
        <div className="bubble-ring-outer" />
        <div className="bubble-ring-inner" />
        <div className="bubble-fill-1" />
        <div className="bubble-fill-2" />
        <div className="bubble-fill-3" />
        <div className="bubble-group">
          <div className="bubble-small-1" />
          <div className="bubble-small-2" />
          <div className="bubble-small-3" />
          <div className="bubble-small-4" />
          <div className="bubble-ring-small-1" />
          <div className="bubble-ring-small-2" />
          <div className="bubble-dot" />
        </div>
        <div className="bubble-highlight" />
      </div>
      <header className="home-header">
        <div className="header-logo">
          <img src={`${BASE}/icons/group-2061.svg`} alt="Logo" className="logo-icon" />
          <span className="logo-text"><span>RE</span><span>INVENTION.AI</span></span>
        </div>
        <div className="header-actions">
          <button className="header-icon-btn" onClick={() => navigate('/search')}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <circle cx="9" cy="9" r="6" stroke="#808283" strokeWidth="1.5"/>
              <path d="M14 14L17 17" stroke="#808283" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
          <button className="header-icon-btn">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M17 10.5C17 6.91 14.09 4 10.5 4C6.91 4 4 6.91 4 10.5C4 14.09 6.91 17 10.5 17C12.3 17 13.93 16.29 15.12 15.12" stroke="#808283" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
          <button className="header-icon-btn">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M10 4V5M10 15V16M4 10H5M15 10H16M6.5 6.5L7.2 7.2M12.8 12.8L13.5 13.5M6.5 13.5L7.2 12.8M12.8 7.2L13.5 6.5" stroke="#808283" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            {unreadCount > 0 && <span className="notification-dot" />}
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <button className="new-chat-btn" onClick={handleNewChat}>
            <div className="new-chat-icon" />
            <span className="new-chat-text">New Chat</span>
          </button>
        </div>
        <nav className="sidebar-nav">
          <button className="nav-btn" onClick={() => navigate('/dashboard')}>
            <div className="nav-icon-wrapper">
              <img src={`${BASE}/icons/svg.svg`} alt="Dashboard" />
            </div>
            <span className="nav-text">Dashboard</span>
          </button>
          <button className="nav-btn" onClick={() => navigate('/worklist')}>
            <div className="nav-icon-wrapper">
              <img src={`${BASE}/icons/svg-1.svg`} alt="Worklist" />
            </div>
            <span className="nav-text">Worklist</span>
          </button>
          <button className="nav-btn" onClick={() => navigate('/marketplace')}>
            <div className="nav-icon-wrapper">
              <img src={`${BASE}/icons/svg-2.svg`} alt="Marketplace" />
            </div>
            <span className="nav-text">Marketplace</span>
          </button>
          <button className="nav-btn" onClick={() => navigate('/projects')}>
            <div className="nav-icon-wrapper">
              <img src={`${BASE}/icons/svg-3.svg`} alt="Projects" />
            </div>
            <span className="nav-text">Projects</span>
          </button>
          <button className="nav-btn" onClick={() => navigate('/favorites')}>
            <div className="nav-icon-wrapper">
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                <path d="M6 3H16V19L11 15L6 19V3Z" stroke="#75787A" strokeWidth="1.5" strokeLinejoin="round"/>
              </svg>
            </div>
            <span className="nav-text">Favorites</span>
          </button>
        </nav>
        <div className="sidebar-middle">
          <div className="sidebar-middle-inner">
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
                <span className="section-title">Projects</span>
                <img src={`${BASE}/icons/svg-4.svg`} alt="Toggle" className="section-chevron" style={{ transform: projectsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
              </button>
              {projectsExpanded && (
                <div className="section-items">
                  <button className="section-item" onClick={() => navigate('/projects')}>
                    <img src={`${BASE}/icons/svg-5.svg`} alt="Create" className="section-item-icon" />
                    <span className="section-item-text">Create Project</span>
                  </button>
                  {projects.map(project => (
                    <button key={project.id} className="section-item" onClick={() => navigate(`/projects/${project.id}`)}>
                      <img src={`${BASE}/icons/svg-6.svg`} alt="Project" className="section-item-icon" />
                      <span className="section-item-text">{project.name.length > 20 ? project.name.slice(0, 17) + '…' : project.name}</span>
                      <img src={`${BASE}/icons/svg-7.svg`} alt="Expand" className="section-item-chevron" />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
                <span className="section-title">Recent Chats</span>
                <img src={`${BASE}/icons/svg-4.svg`} alt="Toggle" className="section-chevron" style={{ transform: chatsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
              </button>
              {chatsExpanded && (
                <div className="section-items">
                  <button className="section-item" onClick={handleNewChat}>
                    <img src={`${BASE}/icons/svg-11.svg`} alt="New Chat" className="section-item-icon" />
                    <span className="section-item-text">Start new chat</span>
                  </button>
                  {recentChats.map(chat => (
                    <button key={chat.id} className="section-item" onClick={() => navigate(`/chats/${chat.id}`)}>
                      <img src={`${BASE}/icons/svg-12.svg`} alt="Chat" className="section-item-icon" />
                      <span className="section-item-text">{chat.title.length > 20 ? chat.title.slice(0, 17) + '…' : chat.title}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="section-header" onClick={() => setArchivesExpanded(!archivesExpanded)}>
                <span className="section-title">Archives</span>
                <img src={`${BASE}/icons/svg-15.svg`} alt="Toggle" className="section-chevron" style={{ transform: archivesExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }} />
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar-wrapper">
              <div className="user-avatar" />
              <div className="user-status" />
            </div>
            <div className="user-info">
              <span className="user-name">Matthew Hogger</span>
              <span className="user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="hero-section">
          <div className="hero-title-wrapper">
            <span className="hero-title">Reinvent </span>
            <span className="hero-subtitle">What's Next.</span>
          </div>
          <button className="library-link" onClick={() => navigate('/marketplace')}>
            <span className="library-text">Library</span>
            <img src={`${BASE}/icons/arrow-3.svg`} alt="Arrow" className="library-arrow" />
          </button>
          <div className="action-cards">
            <div className="action-card">
              <div className="action-card-content">
                <svg width="31" height="29" viewBox="0 0 31 29" fill="none" className="action-card-icon">
                  <defs>
                    <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#46AFB8"/>
                      <stop offset="100%" stopColor="#D9A439"/>
                    </linearGradient>
                  </defs>
                  <circle cx="8" cy="8" r="3" stroke="url(#grad1)" strokeWidth="2"/>
                  <circle cx="23" cy="8" r="3" stroke="url(#grad1)" strokeWidth="2"/>
                  <circle cx="15.5" cy="21" r="3" stroke="url(#grad1)" strokeWidth="2"/>
                  <path d="M10 10L14 18M21 10L17 18" stroke="url(#grad1)" strokeWidth="2"/>
                </svg>
                <span className="action-card-text">Identify the <strong>next best move</strong> for your client and account​</span>
              </div>
            </div>
            <div className="action-card">
              <div className="action-card-content">
                <svg width="31" height="31" viewBox="0 0 31 31" fill="none" className="action-card-icon">
                  <defs>
                    <linearGradient id="grad2" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#46AFB8"/>
                      <stop offset="100%" stopColor="#D9A439"/>
                    </linearGradient>
                  </defs>
                  <path d="M15.5 3L18 10L25 10L19.5 15L22 23L15.5 18L9 23L11.5 15L6 10L13 10L15.5 3Z" stroke="url(#grad2)" strokeWidth="2" strokeLinejoin="round"/>
                </svg>
                <span className="action-card-text">Surface <strong>white-space and growth opportunities</strong></span>
              </div>
            </div>
            <div className="action-card">
              <div className="action-card-content">
                <svg width="31" height="29" viewBox="0 0 31 29" fill="none" className="action-card-icon">
                  <defs>
                    <linearGradient id="grad3" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#46AFB8"/>
                      <stop offset="100%" stopColor="#D9A439"/>
                    </linearGradient>
                  </defs>
                  <circle cx="8" cy="8" r="3" stroke="url(#grad3)" strokeWidth="2"/>
                  <circle cx="23" cy="8" r="3" stroke="url(#grad3)" strokeWidth="2"/>
                  <circle cx="15.5" cy="21" r="3" stroke="url(#grad3)" strokeWidth="2"/>
                  <path d="M10 10L14 18M21 10L17 18" stroke="url(#grad3)" strokeWidth="2"/>
                </svg>
                <span className="action-card-text">Identify <strong>next-wave reinvention opportunities</strong> in client processes</span>
              </div>
            </div>
          </div>
          <div className="carousel-dots">
            <div className="carousel-dot active" />
            <div className="carousel-dot" />
            <div className="carousel-dot" />
          </div>
          <div className="chat-input-box">
            <div className="chat-input-top">
              <input
                ref={inputRef}
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything..."
                className="chat-input-placeholder"
                style={{ border: 'none', background: 'transparent', flex: 1, outline: 'none', fontSize: 'var(--font-size-base)', fontFamily: 'var(--font-family)' }}
              />
            </div>
            <div className="chat-input-bottom">
              <div className="chat-input-left">
                <button className="chat-dropdown">
                  <span className="chat-dropdown-text">Agent</span>
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="chat-dropdown-icon">
                    <path d="M3 4.5L6 7.5L9 4.5" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
                <button className="chat-dropdown">
                  <span className="chat-dropdown-text">Auto</span>
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="chat-dropdown-icon">
                    <path d="M3 4.5L6 7.5L9 4.5" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
              </div>
              <div className="chat-input-right">
                <button className="chat-action-btn">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M8 3V13M3 8H13" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                </button>
                <button className="chat-action-btn">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M8 2V8M8 8C9.66 8 11 9.34 11 11V14M8 8C6.34 8 5 9.34 5 11V14M5 14H11" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
                <button className="chat-action-btn" onClick={handleSendMessage} disabled={isSubmitting}>
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M6 10V2M6 2L2 6M6 2L10 6" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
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