import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, list_projects, list_chats, create_chat, get_notification_count } from '../api-client';
import type { ProjectResponse, ChatResponse } from '../types';

export default function Homeid2237190Page() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [recentChats, setRecentChats] = useState<ChatResponse[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [chatInput, setChatInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(false);
  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false);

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
        console.error('Failed to load data:', e);
      }
    };
    loadData();
  }, []);

  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;
    setIsLoading(true);
    try {
      const chat = await create_chat({ initial_message: chatInput });
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      console.error('Failed to create chat:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleAddMenuToggle = () => {
    setIsAddMenuOpen(!isAddMenuOpen);
  };

  const handleAddFilesOrPhotos = () => {
    setIsAddMenuOpen(false);
  };

  const handleAddToProject = () => {
    setIsAddMenuOpen(false);
  };

  const handleCreateAgent = () => {
    setIsAddMenuOpen(false);
    navigate('/agents/create');
  };

  const handleAddConnectors = () => {
    setIsAddMenuOpen(false);
  };

  return (
    <div className="home-page">
      <div className="home-background">
        <div className="bg-ellipse bg-ellipse-1" />
        <div className="bg-ellipse bg-ellipse-2" />
        <div className="bg-ellipse bg-ellipse-3" />
        <div className="bg-ellipse bg-ellipse-4" />
        <div className="bg-ellipse bg-ellipse-5" />
        <div className="bg-ellipse bg-ellipse-6" />
      </div>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <button className="new-chat-btn" onClick={() => { setChatInput(''); }}>
              <div className="new-chat-icon">
                <div className="new-chat-icon-inner" />
              </div>
              <span className="new-chat-text">New Chat</span>
            </button>
          </div>
          <nav className="sidebar-nav">
            <button className="nav-item" onClick={() => navigate('/dashboard')}>
              <div className="nav-icon-container">
                <img src={`${BASE}/icons/svg.svg`} alt="Dashboard" className="nav-icon" />
              </div>
              <span className="nav-text">Dashboard</span>
            </button>
            <button className="nav-item" onClick={() => navigate('/worklist')}>
              <div className="nav-icon-container">
                <img src={`${BASE}/icons/svg-103.svg`} alt="Worklist" className="nav-icon" />
              </div>
              <span className="nav-text">Worklist</span>
            </button>
            <button className="nav-item" onClick={() => navigate('/marketplace')}>
              <div className="nav-icon-container">
                <img src={`${BASE}/icons/svg-104.svg`} alt="Marketplace" className="nav-icon" />
              </div>
              <span className="nav-text">Marketplace</span>
            </button>
            <button className="nav-item" onClick={() => navigate('/projects')}>
              <div className="nav-icon-container">
                <img src={`${BASE}/icons/svg-105.svg`} alt="Projects" className="nav-icon" />
              </div>
              <span className="nav-text">Projects</span>
            </button>
            <button className="nav-item" onClick={() => navigate('/favorites')}>
              <div className="nav-icon-container">
                <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="#75787A" strokeWidth="1">
                  <path d="M6 3h10a2 2 0 012 2v14l-7-4-7 4V5a2 2 0 012-2z" />
                </svg>
              </div>
              <span className="nav-text">Favorites</span>
            </button>
          </nav>
        </div>
        <div className="sidebar-content">
          <div className="sidebar-scroll">
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
                <span className="section-title">Projects</span>
                <img 
                  src={`${BASE}/icons/svg-4.svg`} 
                  alt="Toggle" 
                  className="section-chevron" 
                  style={{ transform: projectsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }}
                />
              </button>
              {projectsExpanded && (
                <div className="section-list">
                  <button className="section-item" onClick={() => navigate('/projects')}>
                    <img src={`${BASE}/icons/svg-5.svg`} alt="Create" className="section-item-icon" />
                    <span className="section-item-text">Create Project</span>
                  </button>
                  {projects.length > 0 ? projects.slice(0, 3).map((project) => (
                    <button 
                      key={project.id} 
                      className="section-item" 
                      onClick={() => navigate(`/projects/${project.id}`)}
                    >
                      <img src={`${BASE}/icons/svg-6.svg`} alt="Project" className="section-item-icon" />
                      <span className="section-item-text">{project.name}</span>
                      <img src={`${BASE}/icons/svg-7.svg`} alt="Expand" className="section-item-chevron" />
                    </button>
                  )) : (
                    <>
                      <button className="section-item">
                        <img src={`${BASE}/icons/svg-6.svg`} alt="Project" className="section-item-icon" />
                        <span className="section-item-text">Technology Reinv…</span>
                        <img src={`${BASE}/icons/svg-7.svg`} alt="Expand" className="section-item-chevron" />
                      </button>
                      <button className="section-item">
                        <img src={`${BASE}/icons/svg-6.svg`} alt="Project" className="section-item-icon" />
                        <span className="section-item-text">Technology Reinventi…</span>
                      </button>
                      <button className="section-item">
                        <img src={`${BASE}/icons/svg-6.svg`} alt="Project" className="section-item-icon" />
                        <span className="section-item-text">Technology Reinventi…</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
                <span className="section-title">Recent Chats</span>
                <img 
                  src={`${BASE}/icons/svg-4.svg`} 
                  alt="Toggle" 
                  className="section-chevron"
                  style={{ transform: chatsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }}
                />
              </button>
              {chatsExpanded && (
                <div className="section-list">
                  <button className="section-item" onClick={() => { setChatInput(''); }}>
                    <img src={`${BASE}/icons/svg-11.svg`} alt="New" className="section-item-icon" />
                    <span className="section-item-text">Start new chat</span>
                  </button>
                  {recentChats.length > 0 ? recentChats.slice(0, 3).map((chat) => (
                    <button 
                      key={chat.id} 
                      className="section-item" 
                      onClick={() => navigate(`/chats/${chat.id}`)}
                    >
                      <img src={`${BASE}/icons/svg-12.svg`} alt="Chat" className="section-item-icon" />
                      <span className="section-item-text">{chat.title || 'Untitled Chat'}</span>
                    </button>
                  )) : (
                    <>
                      <button className="section-item">
                        <img src={`${BASE}/icons/svg-12.svg`} alt="Chat" className="section-item-icon" />
                        <span className="section-item-text">Technology Reinventi…</span>
                      </button>
                      <button className="section-item">
                        <img src={`${BASE}/icons/svg-12.svg`} alt="Chat" className="section-item-icon" />
                        <span className="section-item-text">Technology Reinventi…</span>
                      </button>
                      <button className="section-item">
                        <img src={`${BASE}/icons/svg-12.svg`} alt="Chat" className="section-item-icon" />
                        <span className="section-item-text">Technology Reinventi…</span>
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
                <img 
                  src={`${BASE}/icons/svg-15.svg`} 
                  alt="Toggle" 
                  className="section-chevron"
                  style={{ transform: archivesExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }}
                />
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="user-profile">
            <div className="user-avatar-container">
              <div className="user-avatar">
                <div style={{ width: 42, height: 42, background: 'linear-gradient(135deg, #E8D5B7 0%, #B8967A 100%)', borderRadius: '50%' }} />
              </div>
              <div className="user-status" />
            </div>
            <div className="user-info">
              <span className="user-name">Matthew Hogger</span>
              <span className="user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <div className="main-wrapper">
        <header className="topbar">
          <div className="logo">
            <img src={`${BASE}/icons/group-2061-12.svg`} alt="Logo" className="logo-icon" />
            <span className="logo-text"><span>RE</span>INVENTION.AI</span>
          </div>
          <div className="topbar-actions">
            <button className="topbar-btn" title="Search">
              <svg className="topbar-icon" viewBox="0 0 20 20" fill="none" stroke="#808283" strokeWidth="1.5">
                <circle cx="9" cy="9" r="6" />
                <path d="M14 14L18 18" strokeLinecap="round" />
              </svg>
            </button>
            <button className="topbar-btn" title="Theme">
              <svg className="topbar-icon" viewBox="0 0 20 20" fill="none" stroke="#808283" strokeWidth="1.5">
                <path d="M10 2a8 8 0 100 16 8 8 0 000-16z" />
                <path d="M10 2a6 6 0 000 16" fill="#808283" fillOpacity="0.3" />
              </svg>
            </button>
            <button className="topbar-btn" title="Notifications">
              <svg className="topbar-icon" viewBox="0 0 20 20" fill="none" stroke="#808283" strokeWidth="1.5">
                <path d="M10 2a6 6 0 00-6 6c0 2.5-1 5-1 5h14s-1-2.5-1-5a6 6 0 00-6-6z" />
                <path d="M8.5 17a2 2 0 003 0" />
              </svg>
              {unreadCount > 0 && <span className="notification-badge" />}
            </button>
          </div>
        </header>
        <div className="main-content">
          <div className="hero-visual">
            <div className="hero-bubble-outer" />
            <div className="hero-bubble-glow" />
            <div className="hero-bubble-white" />
            <div className="hero-bubble-inner" />
            <div className="hero-accent-group">
              <div className="hero-accent-1" />
              <div className="hero-accent-2" />
              <div className="hero-accent-ring" />
            </div>
          </div>
          <div className="content-area">
            <div className="hero-header" style={{ position: 'relative', width: '100%' }}>
              <div className="hero-title-row">
                <h1 className="hero-title">Reinvent</h1>
              </div>
              <p className="hero-subtitle">What's Next.</p>
              <a className="library-link" onClick={() => navigate('/marketplace')}>
                <span className="library-link-text">Library</span>
                <img src={`${BASE}/icons/arrow-3.svg`} alt="Arrow" className="library-arrow" />
              </a>
            </div>
            <div className="action-cards">
              <div className="action-card">
                <svg className="action-card-icon" viewBox="0 0 31 29" fill="none">
                  <defs>
                    <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#46AFB8" />
                      <stop offset="100%" stopColor="#D9A439" />
                    </linearGradient>
                  </defs>
                  <path d="M4 10h8M4 14h8M4 18h6M18 6v18M14 12h8M14 16h8M14 20h6" stroke="url(#grad1)" strokeWidth="2" strokeLinecap="round" />
                </svg>
                <p className="action-card-text">
                  Identify the <strong>next best move</strong> for your client and account
                </p>
              </div>
              <div className="action-card">
                <svg className="action-card-icon" viewBox="0 0 31 31" fill="none">
                  <defs>
                    <linearGradient id="grad2" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#46AFB8" />
                      <stop offset="100%" stopColor="#D9A439" />
                    </linearGradient>
                  </defs>
                  <path d="M15.5 3l3 9h9l-7.5 5.5 3 9-7.5-5.5-7.5 5.5 3-9L4 12h9l3-9z" stroke="url(#grad2)" strokeWidth="2" strokeLinejoin="round" />
                </svg>
                <p className="action-card-text">
                  Surface <strong>white-space and growth opportunities</strong>
                </p>
              </div>
              <div className="action-card">
                <svg className="action-card-icon" viewBox="0 0 31 29" fill="none">
                  <defs>
                    <linearGradient id="grad3" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#46AFB8" />
                      <stop offset="100%" stopColor="#D9A439" />
                    </linearGradient>
                  </defs>
                  <path d="M4 10h8M4 14h8M4 18h6M18 6v18M14 12h8M14 16h8M14 20h6" stroke="url(#grad3)" strokeWidth="2" strokeLinecap="round" />
                </svg>
                <p className="action-card-text">
                  Identify <strong>next-wave reinvention opportunities</strong> in client processes
                </p>
              </div>
            </div>
            <div className="carousel-dots">
              <span className="dot active" />
              <span className="dot" />
              <span className="dot" />
            </div>
            <div className="chat-box-wrapper">
              <div className="chat-box chat-box-with-border">
                <div className="chat-input-row">
                  <input
                    type="text"
                    className="chat-input-field"
                    placeholder="Ask anything..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={isLoading}
                  />
                </div>
                <div className="chat-bottom">
                  <div className="chat-left">
                    <button className="chat-dropdown">
                      <span className="chat-dropdown-text">Agent</span>
                      <svg className="chat-dropdown-icon" viewBox="0 0 12 12" fill="none" stroke="#74777A" strokeWidth="1">
                        <path d="M3 5l3 3 3-3" />
                      </svg>
                    </button>
                    <button className="chat-dropdown">
                      <span className="chat-dropdown-text">Auto</span>
                      <svg className="chat-dropdown-icon" viewBox="0 0 12 12" fill="none" stroke="#74777A" strokeWidth="1">
                        <path d="M3 5l3 3 3-3" />
                      </svg>
                    </button>
                  </div>
                  <div className="chat-right">
                    <button 
                      className="chat-action-btn chat-action-btn-dark" 
                      title="Add"
                      onClick={handleAddMenuToggle}
                    >
                      <svg className="chat-action-icon" viewBox="0 0 16 16" fill="none" stroke="#1D163D" strokeWidth="1">
                        <path d="M8 3v10M3 8h10" strokeLinecap="round" />
                      </svg>
                    </button>
                    <button className="chat-action-btn" title="Microphone">
                      <svg className="chat-action-icon" viewBox="0 0 16 16" fill="none" stroke="#74777A" strokeWidth="1">
                        <rect x="5" y="2" width="6" height="9" rx="3" />
                        <path d="M3 8a5 5 0 0010 0M8 14v-3" strokeLinecap="round" />
                      </svg>
                    </button>
                    <button 
                      className="chat-action-btn chat-action-btn-gradient" 
                      title="Send"
                      onClick={handleSendMessage}
                      disabled={isLoading}
                    >
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                        <path d="M6 10V2M6 2L2 6M6 2l4 4" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
              {isAddMenuOpen && (
                <div className="add-menu">
                  <div className="add-menu-section">
                    <button className="add-menu-item" onClick={handleAddFilesOrPhotos}>
                      <img src={`${BASE}/icons/paperclip.svg`} alt="Paperclip" style={{ width: 20, height: 20 }} />
                      <span className="add-menu-item-text">Add files or photos</span>
                    </button>
                    <button className="add-menu-item add-menu-item-with-chevron" onClick={handleAddToProject}>
                      <img src={`${BASE}/icons/vector.svg`} alt="Folder" style={{ width: 17, height: 14 }} />
                      <span className="add-menu-item-text">Add to project</span>
                      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" style={{ marginLeft: 'auto' }}>
                        <path d="M8 5l5 5-5 5" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  </div>
                  <div className="add-menu-divider" />
                  <div className="add-menu-section">
                    <button className="add-menu-item add-menu-item-highlighted" onClick={handleCreateAgent}>
                      <div className="add-menu-agent-icon">
                        <div className="agent-icon-head" />
                        <div className="agent-icon-body" />
                        <div className="agent-icon-eye agent-icon-eye-left" />
                        <div className="agent-icon-eye agent-icon-eye-right" />
                      </div>
                      <span className="add-menu-item-text add-menu-item-text-dark">Create an Agent</span>
                    </button>
                    <button className="add-menu-item" onClick={handleAddConnectors}>
                      <img src={`${BASE}/icons/route.svg`} alt="Route" style={{ width: 20, height: 20 }} />
                      <span className="add-menu-item-text add-menu-item-text-muted">Add Connectors</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
          <footer className="footer">© 2026 Accenture. All rights reserved.</footer>
        </div>
      </div>
      {isAddMenuOpen && <div className="add-menu-backdrop" onClick={() => setIsAddMenuOpen(false)} />}
    </div>
  );
}