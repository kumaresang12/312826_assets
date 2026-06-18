import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, get_dashboard_stats, get_chats, get_projects } from '../api-client';
import type { DashboardStatsResponse, ChatResponse, ProjectResponse } from '../types';

export default function HomePage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [recentChats, setRecentChats] = useState<ChatResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [isActionsOpen, setIsActionsOpen] = useState(false);
  const [isProjectDropdownOpen, setIsProjectDropdownOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [statsRes, chatsRes, projectsRes] = await Promise.all([
          get_dashboard_stats(),
          get_chats({ page_size: 10 }),
          get_projects({ page_size: 10 }),
        ]);
        setStats(statsRes);
        setRecentChats(chatsRes.items);
        setProjects(projectsRes.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (chatInput.trim()) {
      navigate(`/chat/new?message=${encodeURIComponent(chatInput)}`);
    }
  };

  const handleQuickAction = (prompt: string) => {
    navigate(`/chat/new?prompt=${prompt}`);
  };

  const handleNewChat = () => navigate('/chat/new');
  const handleCreateProject = () => navigate('/projects');
  const handleNotificationsClick = () => navigate('/notifications');
  const handleSearchClick = () => {};
  const handleThemeToggle = () => {};

  const handleToggleActions = () => {
    setIsActionsOpen(!isActionsOpen);
    if (isActionsOpen) {
      setIsProjectDropdownOpen(false);
    }
  };

  const handleSelectProject = (projectId: string) => {
    setSelectedProjectId(projectId);
    setIsProjectDropdownOpen(false);
  };

  const handleCreateAgent = () => {
    setIsActionsOpen(false);
    navigate('/agents/create');
  };

  const handleAddFiles = () => {
    setIsActionsOpen(false);
  };

  const handleAddConnectors = () => {
    setIsActionsOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.chat-input-wrapper')) {
        setIsActionsOpen(false);
        setIsProjectDropdownOpen(false);
      }
    };
    if (isActionsOpen) {
      document.addEventListener('click', handleClickOutside);
    }
    return () => document.removeEventListener('click', handleClickOutside);
  }, [isActionsOpen]);

  return (
    <Layout
      projects={projects.map((p) => ({ id: p.id, name: p.name }))}
      chats={recentChats.map((c) => ({ id: c.id, title: c.title }))}
      onNewChat={handleNewChat}
      onCreateProject={handleCreateProject}
      onNotificationsClick={handleNotificationsClick}
      onSearchClick={handleSearchClick}
      onThemeToggle={handleThemeToggle}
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
          <div style={{ color: 'red', marginBottom: 16 }}>
            {error}
            <button onClick={() => window.location.reload()} style={{ marginLeft: 8 }}>
              Retry
            </button>
          </div>
        )}
        {isLoading ? (
          <div style={{ color: 'var(--color-primary)' }}>Loading...</div>
        ) : (
          <>
            <div className="hero-section" style={{ position: 'relative' }}>
              <div className="hero-title">
                <span className="hero-reinvent">Reinvent </span>
                <span className="hero-subtitle">What's Next.</span>
              </div>
              <a className="library-link" onClick={() => navigate('/marketplace')}>
                <span className="library-link-text">Library</span>
                <img src={`${BASE}/icons/arrow-3.svg`} alt="arrow" className="library-link-arrow" />
              </a>
              <div className="feature-cards">
                <div className="feature-card" onClick={() => handleQuickAction('nextbest')}>
                  <div className="feature-card-content">
                    <img src={`${BASE}/icons/dataflow-01.svg`} alt="dataflow" className="feature-card-icon" />
                    <div className="feature-card-text">
                      <span className="normal">Identify the </span>
                      <span className="bold">next best move</span>
                      <span className="normal"> for your client and account</span>
                    </div>
                  </div>
                </div>
                <div className="feature-card" onClick={() => handleQuickAction('whitespace')}>
                  <div className="feature-card-content">
                    <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="feature-card-icon" />
                    <div className="feature-card-text">
                      <span className="normal">Surface </span>
                      <span className="bold">white-space and growth opportunities</span>
                    </div>
                  </div>
                </div>
                <div className="feature-card" onClick={() => handleQuickAction('nextwave')}>
                  <div className="feature-card-content">
                    <img src={`${BASE}/icons/dataflow-01.svg`} alt="dataflow" className="feature-card-icon" />
                    <div className="feature-card-text">
                      <span className="normal">Identify </span>
                      <span className="bold">next-wave reinvention opportunities</span>
                      <span className="normal"> in client processes</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="carousel-dots">
                <div className="carousel-dot active" />
                <div className="carousel-dot" />
                <div className="carousel-dot" />
              </div>
            </div>
            <form className="chat-input-wrapper" onSubmit={handleChatSubmit} style={{ position: 'relative' }}>
              <div className="chat-box">
                <div className="chat-box-top">
                  <input
                    type="text"
                    className="chat-box-input"
                    placeholder="Ask anything..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                  />
                </div>
                <div className="chat-box-bottom">
                  <div className="chat-box-left">
                    <div className="chat-box-tag">
                      <span className="chat-box-tag-text">Agent</span>
                      <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="chat-box-tag-icon" />
                    </div>
                    <div className="chat-box-tag">
                      <span className="chat-box-tag-text">Auto</span>
                      <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="chat-box-tag-icon" />
                    </div>
                  </div>
                  <div className="chat-box-right">
                    <button 
                      type="button" 
                      className="chat-box-action"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleActions();
                      }}
                      style={{ borderColor: isActionsOpen ? 'var(--color-accent)' : 'var(--color-border)' }}
                    >
                      <img src={`${BASE}/icons/plus.svg`} alt="add" className="chat-box-action-icon" />
                    </button>
                    <button type="button" className="chat-box-action">
                      <img src={`${BASE}/icons/microphone-01.svg`} alt="mic" className="chat-box-action-icon" />
                    </button>
                    <button type="submit" className="chat-box-action" style={{ background: 'linear-gradient(134deg, #46AFB8, #D9A439)', border: 'none' }}>
                      <img src={`${BASE}/icons/arrow-3.svg`} alt="send" className="chat-box-arrow-icon" style={{ transform: 'rotate(-90deg)', filter: 'brightness(0) invert(1)' }} />
                    </button>
                  </div>
                </div>
              </div>
              {isActionsOpen && (
                <div className="actions-panel" onClick={(e) => e.stopPropagation()}>
                  <div className="actions-panel-inner">
                    <div className="actions-panel-section">
                      <button className="action-button" onClick={handleAddFiles}>
                        <img src={`${BASE}/icons/paperclip.svg`} alt="paperclip" style={{ width: 20, height: 20 }} />
                        <span className="action-button-text">Add files or photos</span>
                      </button>
                      <div className="action-button-with-dropdown">
                        <button 
                          className="action-button" 
                          onClick={() => setIsProjectDropdownOpen(!isProjectDropdownOpen)}
                          style={{ width: '100%' }}
                        >
                          <img src={`${BASE}/icons/container-6.svg`} alt="project" style={{ width: 20, height: 20 }} />
                          <span className="action-button-text" style={{ flex: 1, textAlign: 'left' }}>Add to project</span>
                          <img 
                            src={`${BASE}/icons/chevron-down.svg`} 
                            alt="chevron" 
                            style={{ width: 20, height: 20, transform: isProjectDropdownOpen ? 'rotate(180deg)' : 'rotate(-90deg)' }} 
                          />
                        </button>
                        {isProjectDropdownOpen && (
                          <div className="project-dropdown">
                            {projects.length === 0 ? (
                              <div className="project-dropdown-empty">No projects available</div>
                            ) : (
                              projects.map((p) => (
                                <button
                                  key={p.id}
                                  className={`project-dropdown-item${selectedProjectId === p.id ? ' selected' : ''}`}
                                  onClick={() => handleSelectProject(p.id)}
                                >
                                  {p.name}
                                </button>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="actions-panel-divider" />
                    <div className="actions-panel-section">
                      <button className="action-button action-button-highlight" onClick={handleCreateAgent}>
                        <div className="action-button-agent-icon">
                          <div className="agent-icon-top" />
                          <div className="agent-icon-bottom" />
                        </div>
                        <span className="action-button-text" style={{ color: 'var(--color-accent)' }}>Create an Agent</span>
                      </button>
                      <button className="action-button action-button-disabled" onClick={handleAddConnectors}>
                        <img src={`${BASE}/icons/route.svg`} alt="route" style={{ width: 20, height: 20, opacity: 0.5 }} />
                        <span className="action-button-text" style={{ opacity: 0.5 }}>Add Connectors</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </form>
          </>
        )}
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
      <style>{`
        .actions-panel {
          position: absolute;
          top: 100%;
          left: 50%;
          transform: translateX(-50%);
          width: 240px;
          background: var(--color-secondary);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          box-shadow: 0px 4px 22px 0px rgba(116, 119, 122, 0.2);
          z-index: 100;
          margin-top: var(--space-2);
        }
        .actions-panel-inner {
          display: flex;
          flex-direction: column;
          padding: var(--space-3);
          gap: var(--space-2);
        }
        .actions-panel-section {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .actions-panel-divider {
          height: 1px;
          background: var(--color-border);
          margin: var(--space-2) 0;
        }
        .action-button {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          padding: 6px var(--space-2);
          background: transparent;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          transition: background 0.15s;
          width: 100%;
        }
        .action-button:hover {
          background: rgba(0, 0, 0, 0.03);
        }
        .action-button-highlight {
          background: var(--color-light);
        }
        .action-button-highlight:hover {
          background: rgba(245, 248, 248, 0.8);
        }
        .action-button-disabled {
          cursor: default;
        }
        .action-button-disabled:hover {
          background: transparent;
        }
        .action-button-text {
          font-family: var(--font-inter);
          font-size: 14px;
          font-weight: 400;
          line-height: 100%;
          letter-spacing: -0.14px;
          color: var(--color-primary);
        }
        .action-button-with-dropdown {
          position: relative;
        }
        .action-button-agent-icon {
          width: 20px;
          height: 20px;
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
        }
        .agent-icon-top {
          width: 12px;
          height: 9px;
          border: 1px solid var(--color-accent);
          border-radius: 5px;
          margin-bottom: 2px;
          position: relative;
        }
        .agent-icon-top::before,
        .agent-icon-top::after {
          content: '';
          position: absolute;
          width: 2px;
          height: 2px;
          background: var(--color-accent);
          border-radius: 1px;
          top: 3px;
        }
        .agent-icon-top::before {
          left: 3px;
        }
        .agent-icon-top::after {
          right: 3px;
        }
        .agent-icon-bottom {
          width: 16px;
          height: 7px;
          border: 1px solid var(--color-accent);
          border-radius: 5px;
        }
        .project-dropdown {
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          background: var(--color-secondary);
          border: 1px solid var(--color-border);
          border-radius: 6px;
          box-shadow: 0px 4px 12px 0px rgba(0, 0, 0, 0.1);
          z-index: 101;
          margin-top: var(--space-1);
          max-height: 160px;
          overflow-y: auto;
        }
        .project-dropdown-item {
          display: block;
          width: 100%;
          padding: var(--space-2) var(--space-3);
          background: transparent;
          border: none;
          text-align: left;
          font-family: var(--font-inter);
          font-size: 13px;
          font-weight: 400;
          color: var(--color-primary);
          cursor: pointer;
          transition: background 0.15s;
        }
        .project-dropdown-item:hover {
          background: var(--color-light);
        }
        .project-dropdown-item.selected {
          background: var(--color-light);
          color: var(--color-accent);
          font-weight: 500;
        }
        .project-dropdown-empty {
          padding: var(--space-3);
          font-size: 13px;
          color: var(--color-primary);
          text-align: center;
        }
      `}</style>
    </Layout>
  );
}