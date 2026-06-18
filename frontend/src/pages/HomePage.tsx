import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, get_dashboard_stats, get_chats, get_projects, get_user_profile, get_notifications, create_chat, upload_file } from '../api-client';
import type { DashboardStatsResponse, ChatResponse, ProjectResponse, UserProfileResponse, FileResponse } from '../types';
export default function HomePage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [recentChats, setRecentChats] = useState<ChatResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfileResponse | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [creatingChat, setCreatingChat] = useState(false);
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(false);
  const [showActionMenu, setShowActionMenu] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<FileResponse[]>([]);
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [statsRes, chatsRes, projectsRes, profileRes, notifRes] = await Promise.all([
          get_dashboard_stats(),
          get_chats({ page_size: 10 }),
          get_projects({ page_size: 10 }),
          get_user_profile(),
          get_notifications({ page_size: 10 }),
        ]);
        setStats(statsRes);
        setRecentChats(chatsRes.items);
        setProjects(projectsRes.items);
        setUserProfile(profileRes);
        setUnreadCount(notifRes.unread_count);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowActionMenu(false);
        setShowProjectDropdown(false);
      }
    };
    if (showActionMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showActionMenu]);
  const handleNewChat = async () => {
    setCreatingChat(true);
    try {
      const chat = await create_chat({});
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCreatingChat(false);
    }
  };
  const handleChatSubmit = async () => {
    if (!chatInput.trim()) return;
    setCreatingChat(true);
    try {
      const chat = await create_chat({ initial_message: chatInput, project_id: selectedProjectId || undefined });
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCreatingChat(false);
    }
  };
  const handleProjectClick = (id: string) => navigate(`/projects/${id}`);
  const handleChatClick = (id: string) => navigate(`/chats/${id}`);
  const handleCreateProject = () => navigate('/projects/new');
  const handleNotificationClick = () => navigate('/notifications');
  const handleSearchClick = () => {};
  const handleThemeToggle = () => {};
  const handleLibraryCardClick = (category: string) => navigate(`/marketplace?category=${category}`);
  const toggleActionMenu = () => {
    setShowActionMenu(!showActionMenu);
    if (showActionMenu) {
      setShowProjectDropdown(false);
    }
  };
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    try {
      const uploaded = await upload_file(files[0], 'attachment');
      setAttachments([...attachments, uploaded]);
    } catch (err) {
      setError((err as Error).message);
    }
    setShowActionMenu(false);
  };
  const handleProjectSelect = (projectId: string) => {
    setSelectedProjectId(projectId);
    setShowProjectDropdown(false);
    setShowActionMenu(false);
  };
  const handleCreateAgent = () => {
    navigate('/agents/new');
    setShowActionMenu(false);
  };
  const handleAddConnectors = () => {
    setShowActionMenu(false);
  };
  if (isLoading) {
    return (
      <Layout
        projects={[]}
        recentChats={[]}
        userProfile={null}
        unreadCount={0}
        onNewChat={handleNewChat}
        onStartNewChat={handleNewChat}
        onProjectClick={handleProjectClick}
        onChatClick={handleChatClick}
        onCreateProject={handleCreateProject}
        onNotificationClick={handleNotificationClick}
        onSearchClick={handleSearchClick}
        onThemeToggle={handleThemeToggle}
        projectsExpanded={projectsExpanded}
        chatsExpanded={chatsExpanded}
        archivesExpanded={archivesExpanded}
        onToggleProjects={() => setProjectsExpanded(!projectsExpanded)}
        onToggleChats={() => setChatsExpanded(!chatsExpanded)}
        onToggleArchives={() => setArchivesExpanded(!archivesExpanded)}
      >
        <div className="home-background">
          <div className="bg-ellipse bg-ellipse-1" />
          <div className="bg-ellipse bg-ellipse-2" />
        </div>
        <div className="home-content">
          <div className="loading-skeleton" style={{ width: 300, height: 94, marginBottom: 40 }} />
          <div style={{ display: 'flex', gap: 24 }}>
            <div className="loading-skeleton" style={{ width: 324, height: 144 }} />
            <div className="loading-skeleton" style={{ width: 323, height: 144 }} />
            <div className="loading-skeleton" style={{ width: 324, height: 144 }} />
          </div>
        </div>
      </Layout>
    );
  }
  return (
    <Layout
      projects={projects}
      recentChats={recentChats}
      userProfile={userProfile}
      unreadCount={unreadCount}
      onNewChat={handleNewChat}
      onStartNewChat={handleNewChat}
      onProjectClick={handleProjectClick}
      onChatClick={handleChatClick}
      onCreateProject={handleCreateProject}
      onNotificationClick={handleNotificationClick}
      onSearchClick={handleSearchClick}
      onThemeToggle={handleThemeToggle}
      projectsExpanded={projectsExpanded}
      chatsExpanded={chatsExpanded}
      archivesExpanded={archivesExpanded}
      onToggleProjects={() => setProjectsExpanded(!projectsExpanded)}
      onToggleChats={() => setChatsExpanded(!chatsExpanded)}
      onToggleArchives={() => setArchivesExpanded(!archivesExpanded)}
    >
      <div className="home-background">
        <div className="bg-ellipse bg-ellipse-1" />
        <div className="bg-ellipse bg-ellipse-2" />
        <div className="bg-ellipse bg-ellipse-3" />
        <div className="bg-ellipse bg-ellipse-4" />
        <div className="bg-ellipse bg-ellipse-5" />
        <div className="bg-ellipse bg-ellipse-6" />
      </div>
      <div className="home-content">
        {error && (
          <div className="error-banner">
            <span className="error-banner-text">{error}</span>
            <button className="error-retry-btn" onClick={() => window.location.reload()}>Retry</button>
          </div>
        )}
        <div className="hero-orb">
          <div className="orb-outer" />
          <div className="orb-inner" />
          <div className="orb-glow" />
          <div className="orb-highlight" />
          <div className="orb-bubbles">
            <div className="bubble bubble-1" />
            <div className="bubble bubble-2" />
            <div className="bubble bubble-3" />
          </div>
        </div>
        <div className="hero-section">
          <div className="hero-title-wrap">
            <span className="hero-title">Reinvent</span>
            <span className="hero-subtitle">What's Next.</span>
          </div>
          <div className="library-link" onClick={() => navigate('/marketplace')}>
            <span className="library-link-text">Library</span>
            <img src={`${BASE}/icons/arrow-3.svg`} alt="arrow" className="library-link-icon" />
          </div>
        </div>
        <div className="library-cards">
          <div className="library-card" onClick={() => handleLibraryCardClick('Strategy')}>
            <img src={`${BASE}/icons/dataflow-01.svg`} alt="dataflow" className="library-card-icon" />
            <span className="library-card-text">Identify the <strong>next best move</strong> for your client and account</span>
          </div>
          <div className="library-card" onClick={() => handleLibraryCardClick('Strategy')}>
            <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="library-card-icon" />
            <span className="library-card-text">Surface <strong>white-space and growth opportunities</strong></span>
          </div>
          <div className="library-card" onClick={() => handleLibraryCardClick('Technology')}>
            <img src={`${BASE}/icons/dataflow-01.svg`} alt="dataflow" className="library-card-icon" />
            <span className="library-card-text">Identify <strong>next-wave reinvention opportunities</strong> in client processes</span>
          </div>
        </div>
        <div className="carousel-dots">
          <div className="carousel-dot active" />
          <div className="carousel-dot" />
          <div className="carousel-dot" />
        </div>
        <div className="chat-input-wrapper" style={{ position: 'relative' }}>
          {showActionMenu && (
            <div ref={menuRef} className="chat-action-menu">
              <div className="action-menu-section">
                <button className="action-item" onClick={() => fileInputRef.current?.click()}>
                  <img src={`${BASE}/icons/paperclip.svg`} alt="attach" style={{ width: 20, height: 20 }} />
                  <span className="action-item-text">Add files or photos</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  style={{ display: 'none' }}
                  onChange={handleFileUpload}
                  accept="*/*"
                />
                <div className="project-dropdown">
                  <button className="action-item" onClick={() => setShowProjectDropdown(!showProjectDropdown)}>
                    <img src={`${BASE}/icons/container-6.svg`} alt="project" style={{ width: 20, height: 20 }} />
                    <span className="action-item-text">Add to project</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 20, height: 20, marginLeft: 'auto', transform: showProjectDropdown ? 'rotate(180deg)' : 'rotate(-90deg)' }} />
                  </button>
                  {showProjectDropdown && (
                    <div className="project-dropdown-list">
                      {projects.map((p) => (
                        <button key={p.id} className="project-dropdown-item" onClick={() => handleProjectSelect(p.id)}>
                          <span style={{ color: selectedProjectId === p.id ? 'var(--color-accent)' : 'var(--color-primary)' }}>{p.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="action-menu-divider" />
              <div className="action-menu-section">
                <button className="action-item action-item-highlight" onClick={handleCreateAgent}>
                  <div className="agent-icon">
                    <div className="agent-icon-box" />
                    <div className="agent-icon-box agent-icon-box-bottom" />
                    <div className="agent-icon-dot" />
                    <div className="agent-icon-dot agent-icon-dot-right" />
                  </div>
                  <span className="action-item-text" style={{ color: 'var(--color-accent)' }}>Create an Agent</span>
                </button>
                <button className="action-item action-item-disabled" onClick={handleAddConnectors}>
                  <img src={`${BASE}/icons/route.svg`} alt="connectors" style={{ width: 20, height: 20, opacity: 0.5 }} />
                  <span className="action-item-text" style={{ color: 'rgba(117, 120, 122, 0.5)' }}>Add Connectors</span>
                </button>
              </div>
            </div>
          )}
          <div className="chat-input-top">
            <input
              type="text"
              className="chat-input-placeholder"
              placeholder="I am looking for help with reinvention journey to create a strategic roadmap with a journey plan"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleChatSubmit()}
            />
          </div>
          {attachments.length > 0 && (
            <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
              {attachments.map((a) => (
                <div key={a.id} style={{ background: 'var(--color-light)', padding: '4px 8px', borderRadius: 4, fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span>{a.filename}</span>
                  <button onClick={() => setAttachments(attachments.filter(f => f.id !== a.id))} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14 }}>×</button>
                </div>
              ))}
            </div>
          )}
          <div className="chat-input-bottom">
            <div className="chat-input-left">
              <button className="chat-dropdown">
                <span className="chat-dropdown-text">Agent</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="chat-dropdown-icon" />
              </button>
              <button className="chat-dropdown">
                <span className="chat-dropdown-text">Auto</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="chat-dropdown-icon" />
              </button>
            </div>
            <div className="chat-input-right">
              <button className="chat-action-btn" onClick={toggleActionMenu} style={{ borderColor: showActionMenu ? 'var(--color-accent)' : 'var(--color-border)' }}>
                <img src={`${BASE}/icons/plus.svg`} alt="add" className="chat-action-icon" />
              </button>
              <button className="chat-action-btn">
                <img src={`${BASE}/icons/microphone-01.svg`} alt="mic" className="chat-action-icon" />
              </button>
              <button className="chat-send-btn" onClick={handleChatSubmit} disabled={creatingChat}>
                <img src={`${BASE}/icons/arrow-3.svg`} alt="send" style={{ width: 12, height: 12, transform: 'rotate(-90deg)', filter: 'brightness(0) invert(1)' }} />
              </button>
            </div>
          </div>
        </div>
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
      <style>{`
        .chat-action-menu {
          position: absolute;
          bottom: 100%;
          left: 50%;
          transform: translateX(-50%);
          width: 240px;
          background: var(--color-secondary);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          box-shadow: 0px 4px 22px 0px rgba(116, 119, 122, 0.2);
          z-index: 100;
          padding: 12px;
          margin-bottom: 8px;
        }
        .action-menu-section {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .action-menu-divider {
          height: 1px;
          background: var(--color-border);
          margin: 6px 0;
        }
        .action-item {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 6px 8px;
          background: transparent;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          width: 100%;
          text-align: left;
          transition: background 0.15s;
        }
        .action-item:hover {
          background: rgba(0, 0, 0, 0.03);
        }
        .action-item-highlight {
          background: var(--color-light);
        }
        .action-item-highlight:hover {
          background: rgba(245, 248, 248, 0.8);
        }
        .action-item-disabled {
          cursor: default;
        }
        .action-item-disabled:hover {
          background: transparent;
        }
        .action-item-text {
          font-size: 14px;
          font-weight: 400;
          line-height: 100%;
          letter-spacing: -0.14px;
          color: var(--color-primary);
        }
        .project-dropdown {
          position: relative;
        }
        .project-dropdown-list {
          display: flex;
          flex-direction: column;
          gap: 2px;
          padding: 4px 0 0 28px;
        }
        .project-dropdown-item {
          padding: 6px 8px;
          background: none;
          border: none;
          cursor: pointer;
          text-align: left;
          font-size: 13px;
          border-radius: 4px;
        }
        .project-dropdown-item:hover {
          background: rgba(0, 0, 0, 0.03);
        }
        .agent-icon {
          width: 20px;
          height: 20px;
          position: relative;
        }
        .agent-icon-box {
          position: absolute;
          width: 12px;
          height: 9px;
          top: 1px;
          left: 4px;
          border: 1px solid var(--color-accent);
          border-radius: 5px;
        }
        .agent-icon-box-bottom {
          top: auto;
          bottom: 1px;
          width: 16px;
          height: 7px;
          left: 2px;
        }
        .agent-icon-dot {
          position: absolute;
          width: 2px;
          height: 2px;
          background: var(--color-accent);
          border-radius: 1px;
          top: 5px;
          left: 7px;
        }
        .agent-icon-dot-right {
          left: 11px;
        }
        .chat-send-btn {
          width: 28px;
          height: 28px;
          border-radius: 9999px;
          border: none;
          background: linear-gradient(134deg, #46AFB8, #D9A439);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: opacity 0.15s;
        }
        .chat-send-btn:hover {
          opacity: 0.9;
        }
        .chat-send-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
      `}</style>
    </Layout>
  );
}