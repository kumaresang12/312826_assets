import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_dashboard, create_chat, create_project, list_projects, list_chats } from '../api-client';
import type { DashboardResponse, Project, Chat, ProjectCreate } from '../types';

const Homeid2237190Page: React.FC = () => {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);
  const [chatInput, setChatInput] = useState('I am looking for help with reinvention journey to create a strategic roadmap with a journey plan');
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(false);
  const [creatingChat, setCreatingChat] = useState(false);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [projectForm, setProjectForm] = useState<ProjectCreate>({ name: '', description: '' });
  const [creatingProject, setCreatingProject] = useState(false);
  const [showAddMenu, setShowAddMenu] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [dashboardData, projectsData, chatsData] = await Promise.all([
          get_dashboard(),
          list_projects(),
          list_chats()
        ]);
        setDashboard(dashboardData);
        setProjects(projectsData.items);
        setChats(chatsData.items);
      } catch (e) {
        console.error('Failed to load data:', e);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const handleNewChat = async () => {
    setCreatingChat(true);
    try {
      const chat = await create_chat({ initial_message: chatInput || undefined });
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      console.error('Failed to create chat:', e);
    } finally {
      setCreatingChat(false);
    }
  };

  const handleCreateProject = async () => {
    if (!projectForm.name.trim()) return;
    setCreatingProject(true);
    try {
      const project = await create_project(projectForm);
      setProjects([project, ...projects]);
      setShowProjectModal(false);
      setProjectForm({ name: '', description: '' });
    } catch (e) {
      console.error('Failed to create project:', e);
    } finally {
      setCreatingProject(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleNewChat();
    }
  };

  const truncateText = (text: string, maxLength: number = 20) => {
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength) + '…';
  };

  const handleAddMenuClick = () => {
    setShowAddMenu(!showAddMenu);
  };

  const handleCreateAgent = () => {
    setShowAddMenu(false);
    navigate('/agents/new');
  };

  return (
    <div className="home-container">
      <div className="background-effects">
        <div className="bg-ellipse bg-ellipse-1" />
        <div className="bg-ellipse bg-ellipse-2" />
        <div className="bg-ellipse bg-ellipse-3" />
        <div className="bg-ellipse bg-ellipse-4" />
        <div className="bg-ellipse bg-ellipse-5" />
        <div className="bg-ellipse bg-ellipse-6" />
        <div className="bg-vector-1" />
        <div className="bg-vector-2" />
        <div className="orb-container">
          <div className="orb-outer" />
          <div className="orb-inner-glow" />
          <div className="orb-white-fill" />
          <div className="orb-white-inner" />
          <div className="orb-border-thin" />
          <div className="bubble-group">
            <div className="bubble bubble-1" />
            <div className="bubble bubble-2" />
            <div className="bubble bubble-3" />
            <div className="bubble bubble-4" />
            <div className="bubble bubble-ring-1" />
            <div className="bubble bubble-ring-2" />
            <div className="bubble bubble-dot" />
          </div>
          <div className="highlight-dot" />
        </div>
      </div>
      <div className="topbar">
        <div className="logo-container">
          <div className="logo-icon" />
          <span className="logo-text">
            <span>RE</span>
            <span>INVENTION.AI</span>
          </span>
        </div>
        <div className="topbar-actions">
          <button className="topbar-btn" onClick={() => {}}>
            <svg className="icon" viewBox="0 0 20 20" fill="none">
              <path d="M17.5 17.5L13.875 13.875M15.8333 9.16667C15.8333 12.8486 12.8486 15.8333 9.16667 15.8333C5.48477 15.8333 2.5 12.8486 2.5 9.16667C2.5 5.48477 5.48477 2.5 9.16667 2.5C12.8486 2.5 15.8333 5.48477 15.8333 9.16667Z" stroke="#808283" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <button className="topbar-btn" onClick={() => {}}>
            <svg className="icon" viewBox="0 0 20 20" fill="none">
              <path d="M10 2.5C10 2.5 7.5 5 7.5 10C7.5 15 10 17.5 10 17.5M10 2.5C14.1421 2.5 17.5 5.85786 17.5 10C17.5 14.1421 14.1421 17.5 10 17.5M10 2.5C5.85786 2.5 2.5 5.85786 2.5 10C2.5 14.1421 5.85786 17.5 10 17.5" stroke="#808283" strokeWidth="1" strokeLinecap="round"/>
            </svg>
          </button>
          <button className="topbar-btn" onClick={() => navigate('/notifications')} style={{ position: 'relative' }}>
            <svg className="icon" viewBox="0 0 20 20" fill="none">
              <path d="M7.79166 17.5C8.35752 18.0187 9.13926 18.3333 10 18.3333C10.8607 18.3333 11.6425 18.0187 12.2083 17.5M15 6.66667C15 5.34058 14.4732 4.06881 13.5355 3.13113C12.5979 2.19345 11.3261 1.66667 10 1.66667C8.67392 1.66667 7.40215 2.19345 6.46447 3.13113C5.52679 4.06881 5 5.34058 5 6.66667C5 9.24182 4.35037 11.005 3.62469 12.1712C3.0126 13.1563 2.70655 13.6489 2.71777 13.784C2.73019 13.9359 2.76238 13.9939 2.88655 14.0847C2.99657 14.1667 3.49361 14.1667 4.48768 14.1667H15.5123C16.5064 14.1667 17.0034 14.1667 17.1135 14.0847C17.2376 13.9939 17.2698 13.9359 17.2822 13.784C17.2935 13.6489 16.9874 13.1563 16.3753 12.1712C15.6496 11.005 15 9.24182 15 6.66667Z" stroke="#808283" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span className="notification-dot" />
          </button>
        </div>
      </div>
      <aside className="sidebar">
        <div className="sidebar-top">
          <button className="new-chat-btn" onClick={handleNewChat} disabled={creatingChat}>
            <div className="new-chat-icon">
              <div className="ai-icon" />
            </div>
            <span className="new-chat-text">{creatingChat ? 'Creating…' : 'New Chat'}</span>
          </button>
        </div>
        <nav className="sidebar-nav">
          <button className="nav-item" onClick={() => navigate('/dashboard')}>
            <div className="nav-icon-container">
              <svg className="nav-icon" viewBox="0 0 22 22" fill="none">
                <path d="M8 19V11H3V19C3 19.5523 3.44772 20 4 20H7C7.55228 20 8 19.5523 8 19Z" stroke="#75787A" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M19 20H3C2.44772 20 2 19.5523 2 19V4C2 3.44772 2.44772 3 3 3H19C19.5523 3 20 3.44772 20 4V19C20 19.5523 19.5523 20 19 20Z" stroke="#75787A" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <span className="nav-text">Dashboard</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/worklist')}>
            <div className="nav-icon-container">
              <svg className="nav-icon" viewBox="0 0 22 22" fill="none">
                <path d="M7 3H4C3.44772 3 3 3.44772 3 4V20C3 20.5523 3.44772 21 4 21H7" stroke="#75787A" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M15 21H18C18.5523 21 19 20.5523 19 20V4C19 3.44772 18.5523 3 18 3H15" stroke="#75787A" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M8 12H14" stroke="#75787A" strokeLinecap="round"/>
                <path d="M11 9V15" stroke="#75787A" strokeLinecap="round"/>
              </svg>
            </div>
            <span className="nav-text">Worklist</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/marketplace')}>
            <div className="nav-icon-container">
              <img src={`${BASE}/icons/svg-19.svg`} alt="Marketplace" className="nav-icon" style={{ width: 22, height: 22 }} />
            </div>
            <span className="nav-text">Marketplace</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/projects')}>
            <div className="nav-icon-container">
              <img src={`${BASE}/icons/svg-20.svg`} alt="Projects" className="nav-icon" style={{ width: 22, height: 22 }} />
            </div>
            <span className="nav-text">Projects</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/favorites')}>
            <div className="nav-icon-container">
              <img src={`${BASE}/icons/bookmark.svg`} alt="Favorites" className="nav-icon" style={{ width: 22, height: 22 }} />
            </div>
            <span className="nav-text">Favorites</span>
          </button>
        </nav>
        <div className="sidebar-middle">
          <div className="sidebar-scroll">
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
                <span className="section-title">Projects</span>
                <img src={`${BASE}/icons/svg-4.svg`} alt="expand" className={`section-chevron ${!projectsExpanded ? 'collapsed' : ''}`} style={{ width: 14, height: 14 }} />
              </button>
              {projectsExpanded && (
                <div className="section-list">
                  <button className="section-item" onClick={() => setShowProjectModal(true)}>
                    <svg className="section-item-icon" viewBox="0 0 18 18" fill="none" style={{ width: 18, height: 18 }}>
                      <path d="M2 15V4.8C2 4.51997 2 4.37996 2.0545 4.273C2.10243 4.17892 2.17892 4.10243 2.273 4.0545C2.37996 4 2.51997 4 2.8 4H15.2C15.48 4 15.62 4 15.727 4.0545C15.8211 4.10243 15.8976 4.17892 15.9455 4.273C16 4.37996 16 4.51997 16 4.8V15" stroke="#75787A" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M9 8V12" stroke="#75787A" strokeLinecap="round"/>
                      <path d="M7 10H11" stroke="#75787A" strokeLinecap="round"/>
                    </svg>
                    <span className="section-item-text">Create Project</span>
                  </button>
                  {(projects.length > 0 ? projects : dashboard?.recent_projects || []).slice(0, 3).map((project, idx) => (
                    <button key={project.id} className="section-item" onClick={() => navigate(`/projects/${project.id}`)}>
                      <img src={`${BASE}/icons/svg-6.svg`} alt="project" className="section-item-icon" style={{ width: 18, height: 18 }} />
                      <span className="section-item-text">{truncateText(project.name)}</span>
                      {idx === 0 && <img src={`${BASE}/icons/svg-7.svg`} alt="expand" className="section-item-chevron" style={{ width: 14, height: 14 }} />}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
                <span className="section-title">Recent Chats</span>
                <img src={`${BASE}/icons/svg-4.svg`} alt="expand" className={`section-chevron ${!chatsExpanded ? 'collapsed' : ''}`} style={{ width: 14, height: 14 }} />
              </button>
              {chatsExpanded && (
                <div className="section-list">
                  <button className="section-item" onClick={handleNewChat}>
                    <img src={`${BASE}/icons/svg-28.svg`} alt="new chat" className="section-item-icon" style={{ width: 18, height: 18 }} />
                    <span className="section-item-text">Start new chat</span>
                  </button>
                  {(chats.length > 0 ? chats : dashboard?.recent_chats || []).slice(0, 3).map((chat) => (
                    <button key={chat.id} className="section-item" onClick={() => navigate(`/chats/${chat.id}`)}>
                      <img src={`${BASE}/icons/svg-29.svg`} alt="chat" className="section-item-icon" style={{ width: 18, height: 18 }} />
                      <span className="section-item-text">{truncateText(chat.title)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="section-header" onClick={() => setArchivesExpanded(!archivesExpanded)}>
                <span className="section-title">Archives</span>
                <img src={`${BASE}/icons/svg-32.svg`} alt="expand" className={`section-chevron ${!archivesExpanded ? 'collapsed' : ''}`} style={{ width: 14, height: 14 }} />
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="avatar-container">
              <div className="avatar">
                <div style={{ width: '100%', height: '100%', background: 'var(--color-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, color: 'var(--color-primary)' }}>
                  MH
                </div>
              </div>
              <div className="status-indicator" />
            </div>
            <div className="user-info">
              <span className="user-name">Matthew Hogger</span>
              <span className="user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="content-area">
          <div className="hero-section">
            <div className="hero-title-row">
              <span className="hero-title">Reinvent</span>
              <span className="hero-subtitle">What's Next.</span>
            </div>
            <button className="library-link" onClick={() => navigate('/library')}>
              <span className="library-text">Library</span>
              <div className="library-arrow" />
            </button>
            <div className="feature-cards">
              <div className="feature-card">
                <div className="feature-card-content">
                  <svg className="feature-icon" viewBox="0 0 31 29" fill="none">
                    <defs>
                      <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#46AFB8"/>
                        <stop offset="100%" stopColor="#D9A439"/>
                      </linearGradient>
                    </defs>
                    <path d="M4 8H27M4 8V20C4 21.1046 4.89543 22 6 22H25C26.1046 22 27 21.1046 27 20V8M4 8L6 4H25L27 8M10 13H21M10 17H17" stroke="url(#grad1)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <p className="feature-text">
                    Identify the <strong>next best move</strong> for your client and account
                  </p>
                </div>
              </div>
              <div className="feature-card">
                <div className="feature-card-content">
                  <svg className="feature-icon" viewBox="0 0 31 31" fill="none">
                    <defs>
                      <linearGradient id="grad2" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#46AFB8"/>
                        <stop offset="100%" stopColor="#D9A439"/>
                      </linearGradient>
                    </defs>
                    <path d="M12 2L14 8L20 10L14 12L12 18L10 12L4 10L10 8L12 2Z" stroke="url(#grad2)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M22 14L23 17L26 18L23 19L22 22L21 19L18 18L21 17L22 14Z" stroke="url(#grad2)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M7 18L8 21L11 22L8 23L7 26L6 23L3 22L6 21L7 18Z" stroke="url(#grad2)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <p className="feature-text">
                    Surface <strong>white-space and growth opportunities</strong>
                  </p>
                </div>
              </div>
              <div className="feature-card">
                <div className="feature-card-content">
                  <svg className="feature-icon" viewBox="0 0 31 29" fill="none">
                    <defs>
                      <linearGradient id="grad3" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#46AFB8"/>
                        <stop offset="100%" stopColor="#D9A439"/>
                      </linearGradient>
                    </defs>
                    <path d="M4 8H27M4 8V20C4 21.1046 4.89543 22 6 22H25C26.1046 22 27 21.1046 27 20V8M4 8L6 4H25L27 8M10 13H21M10 17H17" stroke="url(#grad3)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <p className="feature-text">
                    Identify <strong>next-wave reinvention opportunities</strong> in client processes
                  </p>
                </div>
              </div>
            </div>
            <div className="carousel-dots">
              <div className="dot active" />
              <div className="dot" />
              <div className="dot" />
            </div>
          </div>
          <div className="chat-box-container">
            <div className="chat-box chat-box-with-content">
              <div className="chat-input-top">
                <textarea
                  placeholder="Ask anything..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="chat-textarea"
                />
              </div>
              <div className="chat-input-bottom">
                <div className="chat-left-controls">
                  <button className="chat-dropdown">
                    <span>Agent</span>
                    <svg className="chevron" viewBox="0 0 12 12" fill="none">
                      <path d="M3 4.5L6 7.5L9 4.5" stroke="#74777A" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </button>
                  <button className="chat-dropdown">
                    <span>Auto</span>
                    <svg className="chevron" viewBox="0 0 12 12" fill="none">
                      <path d="M3 4.5L6 7.5L9 4.5" stroke="#74777A" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </button>
                </div>
                <div className="chat-right-controls">
                  <button className="chat-action-btn chat-action-btn-add" onClick={handleAddMenuClick}>
                    <svg className="icon" viewBox="0 0 16 16" fill="none">
                      <path d="M8 3.5V12.5M3.5 8H12.5" stroke="#1D163D" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </button>
                  <button className="chat-action-btn">
                    <svg className="icon" viewBox="0 0 16 16" fill="none">
                      <path d="M8 1V3M8 13V15M8 5V11M5 11H11C11.5523 11 12 10.5523 12 10V6C12 5.44772 11.5523 5 11 5H5C4.44772 5 4 5.44772 4 6V10C4 10.5523 4.44772 11 5 11Z" stroke="#74777A" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </button>
                  <button className="chat-action-btn chat-action-btn-send" onClick={handleNewChat} disabled={creatingChat}>
                    <svg className="icon" viewBox="0 0 16 16" fill="none">
                      <path d="M8 12V4M8 4L4 8M8 4L12 8" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </button>
                </div>
              </div>
            </div>
            {showAddMenu && (
              <div className="add-menu">
                <div className="add-menu-section">
                  <button className="add-menu-item" onClick={() => setShowAddMenu(false)}>
                    <svg className="add-menu-icon" viewBox="0 0 20 20" fill="none">
                      <path d="M17.5 12.5V13.5C17.5 14.9001 17.5 15.6002 17.2275 16.135C16.9878 16.6054 16.6054 16.9878 16.135 17.2275C15.6002 17.5 14.9001 17.5 13.5 17.5H6.5C5.09987 17.5 4.3998 17.5 3.86502 17.2275C3.39462 16.9878 3.01217 16.6054 2.77248 16.135C2.5 15.6002 2.5 14.9001 2.5 13.5V12.5M14.1667 6.66667L10 2.5M10 2.5L5.83333 6.66667M10 2.5V12.5" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <span>Add files or photos</span>
                  </button>
                  <button className="add-menu-item" onClick={() => setShowAddMenu(false)}>
                    <svg className="add-menu-icon" viewBox="0 0 20 20" fill="none">
                      <path d="M2 16V4.8C2 4.51997 2 4.37996 2.0545 4.273C2.10243 4.17892 2.17892 4.10243 2.273 4.0545C2.37996 4 2.51997 4 2.8 4H17.2C17.48 4 17.62 4 17.727 4.0545C17.8211 4.10243 17.8976 4.17892 17.9455 4.273C18 4.37996 18 4.51997 18 4.8V16" stroke="#74777A" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M6 8H8V11H6V8Z" stroke="#74777A" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <span>Add to project</span>
                    <svg className="add-menu-chevron" viewBox="0 0 20 20" fill="none">
                      <path d="M7.5 5L12.5 10L7.5 15" stroke="#74777A" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </button>
                </div>
                <div className="add-menu-divider" />
                <div className="add-menu-section">
                  <button className="add-menu-item add-menu-item-active" onClick={handleCreateAgent}>
                    <svg className="add-menu-icon" viewBox="0 0 20 20" fill="none">
                      <rect x="4" y="1" width="12" height="9" rx="5" stroke="#1D163D" strokeWidth="1"/>
                      <rect x="2" y="12" width="16" height="7" rx="3.5" stroke="#1D163D" strokeWidth="1"/>
                      <rect x="7" y="5" width="2" height="2" rx="1" fill="#1D163D"/>
                      <rect x="11" y="5" width="2" height="2" rx="1" fill="#1D163D"/>
                    </svg>
                    <span>Create an Agent</span>
                  </button>
                  <button className="add-menu-item add-menu-item-disabled" onClick={() => setShowAddMenu(false)}>
                    <svg className="add-menu-icon" viewBox="0 0 20 20" fill="none">
                      <path d="M3 10C3 10 6 4 10 4C14 4 17 10 17 10C17 10 14 16 10 16C6 16 3 10 3 10Z" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" opacity="0.5"/>
                      <circle cx="10" cy="10" r="3" stroke="#74777A" strokeWidth="1" opacity="0.5"/>
                    </svg>
                    <span style={{ opacity: 0.5 }}>Add Connectors</span>
                  </button>
                </div>
              </div>
            )}
          </div>
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </div>
      </main>
      {showProjectModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
        }}>
          <div style={{
            background: 'var(--color-white)',
            borderRadius: 'var(--radius-lg)',
            padding: 24,
            width: 400,
            maxWidth: '90%',
          }}>
            <h2 style={{ marginBottom: 16, fontSize: 18, fontWeight: 500 }}>Create Project</h2>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', marginBottom: 4, fontSize: 14, color: 'var(--color-primary)' }}>Name *</label>
              <input
                type="text"
                value={projectForm.name}
                onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: 14,
                }}
              />
            </div>
            <div style={{ marginBottom: 24 }}>
              <label style={{ display: 'block', marginBottom: 4, fontSize: 14, color: 'var(--color-primary)' }}>Description</label>
              <textarea
                value={projectForm.description}
                onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
                rows={3}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: 14,
                  resize: 'vertical',
                }}
              />
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowProjectModal(false)}
                style={{
                  padding: '8px 16px',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'transparent',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleCreateProject}
                disabled={creatingProject || !projectForm.name.trim()}
                style={{
                  padding: '8px 16px',
                  border: 'none',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--gradient-brand)',
                  color: 'white',
                  cursor: creatingProject || !projectForm.name.trim() ? 'not-allowed' : 'pointer',
                  opacity: creatingProject || !projectForm.name.trim() ? 0.6 : 1,
                }}
              >
                {creatingProject ? 'Creating…' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Homeid2237190Page;