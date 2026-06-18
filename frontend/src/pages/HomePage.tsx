import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, get_dashboard_stats, get_chats, get_projects, get_current_user, create_chat } from '../api-client';
import type { DashboardStatsResponse, ChatResponse, ProjectResponse, UserResponse, FileResponse } from '../types';

export default function HomePage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [recentChats, setRecentChats] = useState<ChatResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [user, setUser] = useState<UserResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [isCreatingChat, setIsCreatingChat] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [showChatOptions, setShowChatOptions] = useState(false);
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<FileResponse[]>([]);
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [statsRes, chatsRes, projectsRes, userRes] = await Promise.all([
          get_dashboard_stats(),
          get_chats({ page_size: 5 }),
          get_projects({ page_size: 5 }),
          get_current_user(),
        ]);
        setStats(statsRes);
        setRecentChats(chatsRes.items);
        setProjects(projectsRes.items);
        setUser(userRes);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleNewChat = async () => {
    setIsCreatingChat(true);
    try {
      const chat = await create_chat({});
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsCreatingChat(false);
    }
  };

  const handleChatSubmit = async () => {
    if (!chatInput.trim()) return;
    setIsCreatingChat(true);
    try {
      const chat = await create_chat({ initial_message: chatInput, project_id: selectedProject });
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsCreatingChat(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleChatSubmit();
    }
  };

  const handleCreateProject = () => {
    navigate('/projects?create=true');
  };

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    localStorage.setItem('darkMode', String(!darkMode));
  };

  const handleFileUpload = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.onchange = (e) => {
      const files = (e.target as HTMLInputElement).files;
      if (files) {
        console.log('Files selected:', files);
      }
    };
    input.click();
    setShowChatOptions(false);
  };

  const handleProjectSelect = (projectId: string | null) => {
    setSelectedProject(projectId);
    setShowProjectDropdown(false);
  };

  const handleConnectorSelect = () => {
    navigate('/connectors');
    setShowChatOptions(false);
  };

  const handleCreateAgent = () => {
    navigate('/agents/create');
    setShowChatOptions(false);
  };

  return (
    <Layout 
      projects={projects} 
      recentChats={recentChats} 
      user={user}
      onNewChat={handleNewChat}
      onCreateProject={handleCreateProject}
    >
      <header className="topbar">
        <div className="topbar-left">
          <img src={`${BASE}/icons/home-13.svg`} alt="logo" className="logo-icon" />
          <span className="logo-text"><span>RE</span>INVENTION.AI</span>
        </div>
        <div className="topbar-right">
          <button className="topbar-btn" onClick={() => setSearchOpen(!searchOpen)} aria-label="Search">
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" className="topbar-icon" />
          </button>
          <button className="topbar-btn" onClick={toggleDarkMode} aria-label="Toggle theme">
            <img src={`${BASE}/icons/moon-01.svg`} alt="theme" className="topbar-icon" />
          </button>
          <button className="topbar-btn" onClick={() => navigate('/notifications')} aria-label="Notifications">
            <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" className="topbar-icon" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <main className="page-content">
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
            <div style={{ marginBottom: 'var(--space-4)', padding: 'var(--space-3)', background: '#fee', borderRadius: 'var(--radius-sm)', color: '#c00' }}>
              {error}
              <button onClick={() => window.location.reload()} style={{ marginLeft: 'var(--space-2)', background: 'none', border: 'none', textDecoration: 'underline', cursor: 'pointer', color: '#c00' }}>Retry</button>
            </div>
          )}
          <div className="hero-section">
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 'var(--space-4)' }}>
              <div className="library-link" onClick={() => navigate('/marketplace')}>
                <span className="library-link-text">Library</span>
                <img src={`${BASE}/icons/arrow-3.svg`} alt="arrow" className="library-link-icon" />
              </div>
            </div>
            <div className="hero-title-container">
              <span className="hero-title">Reinvent</span>
              <span className="hero-subtitle">What's Next.</span>
            </div>
          </div>
          <div className="feature-cards">
            <div className="feature-card" onClick={() => navigate('/agents/create')}>
              <img src={`${BASE}/icons/dataflow-01.svg`} alt="dataflow" className="feature-card-icon" />
              <div className="feature-card-content">
                <p className="feature-card-text">
                  Identify the <strong>next best move</strong> for your client and account
                </p>
              </div>
            </div>
            <div className="feature-card" onClick={() => navigate('/agents/create')}>
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="feature-card-icon" />
              <div className="feature-card-content">
                <p className="feature-card-text">
                  Surface <strong>white-space and growth opportunities</strong>
                </p>
              </div>
            </div>
            <div className="feature-card" onClick={() => navigate('/agents/create')}>
              <img src={`${BASE}/icons/dataflow-01.svg`} alt="dataflow" className="feature-card-icon" />
              <div className="feature-card-content">
                <p className="feature-card-text">
                  Identify <strong>next-wave reinvention opportunities</strong> in client processes
                </p>
              </div>
            </div>
          </div>
          <div className="carousel-dots">
            <div className="carousel-dot active" />
            <div className="carousel-dot" />
            <div className="carousel-dot" />
          </div>
          <div className="chat-input-container" style={{ position: 'relative' }}>
            <div className="chat-box" style={{ borderImage: 'linear-gradient(135deg, #46AFB8 0%, #D9A439 100%) 1', borderWidth: 1, borderStyle: 'solid' }}>
              <div className="chat-input-top">
                <input
                  type="text"
                  className="chat-input-field"
                  placeholder="I am looking for help with reinvention journey to create a strategic roadmap with a journey plan"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={isCreatingChat}
                  style={{ fontSize: 14, lineHeight: '150%', color: 'var(--color-accent)' }}
                />
              </div>
              <div className="chat-input-bottom">
                <div className="chat-input-left">
                  <button className="chat-dropdown">
                    <span className="chat-dropdown-text">Agent</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="chat-dropdown-icon" />
                  </button>
                  <button className="chat-dropdown">
                    <span className="chat-dropdown-text">Auto</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="chat-dropdown-icon" style={{ transform: 'rotate(180deg)' }} />
                  </button>
                </div>
                <div className="chat-input-right">
                  <button 
                    className="chat-action-btn" 
                    aria-label="Add options"
                    onClick={() => setShowChatOptions(!showChatOptions)}
                    style={{ border: '1px solid var(--color-accent)' }}
                  >
                    <img src={`${BASE}/icons/plus.svg`} alt="plus" className="chat-action-icon" />
                  </button>
                  <button className="chat-action-btn" aria-label="Voice input">
                    <img src={`${BASE}/icons/microphone-01.svg`} alt="mic" className="chat-action-icon" />
                  </button>
                  <button 
                    className="chat-action-btn" 
                    onClick={handleChatSubmit} 
                    disabled={isCreatingChat} 
                    aria-label="Send"
                    style={{ background: 'linear-gradient(134deg, #46AFB8 0%, #D9A439 100%)', border: 'none' }}
                  >
                    <img src={`${BASE}/icons/arrow-3.svg`} alt="send" className="chat-action-icon" style={{ transform: 'rotate(-90deg)', filter: 'brightness(0) invert(1)' }} />
                  </button>
                </div>
              </div>
            </div>
            {showChatOptions && (
              <div className="chat-options-panel" style={{
                position: 'absolute',
                top: '100%',
                left: '50%',
                transform: 'translateX(-50%)',
                marginTop: 8,
                width: 240,
                background: 'var(--color-secondary)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                boxShadow: '0px 4px 22px 0px rgba(116, 119, 122, 0.20)',
                zIndex: 100,
                padding: 12
              }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <button 
                      className="option-button"
                      onClick={handleFileUpload}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 8px',
                        background: 'transparent',
                        border: 'none',
                        borderRadius: 6,
                        cursor: 'pointer',
                        width: '100%',
                        textAlign: 'left'
                      }}
                    >
                      <img src={`${BASE}/icons/paperclip.svg`} alt="attach" style={{ width: 20, height: 20 }} />
                      <span style={{ fontSize: 14, fontWeight: 400, lineHeight: '100%', letterSpacing: '-0.14px', color: 'var(--color-primary)' }}>Add files or photos</span>
                    </button>
                    <div style={{ position: 'relative' }}>
                      <button 
                        className="option-button"
                        onClick={() => setShowProjectDropdown(!showProjectDropdown)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '6px 8px',
                          background: 'transparent',
                          border: 'none',
                          borderRadius: 6,
                          cursor: 'pointer',
                          width: '100%',
                          textAlign: 'left'
                        }}
                      >
                        <img src={`${BASE}/icons/container-6.svg`} alt="project" style={{ width: 20, height: 20 }} />
                        <span style={{ fontSize: 14, fontWeight: 400, lineHeight: '100%', letterSpacing: '-0.14px', color: 'var(--color-primary)', flex: 1 }}>Add to project</span>
                        <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" style={{ width: 20, height: 20, transform: 'rotate(-90deg)' }} />
                      </button>
                      {showProjectDropdown && (
                        <div className="project-dropdown" style={{
                          position: 'absolute',
                          left: '100%',
                          top: 0,
                          marginLeft: 4,
                          width: 180,
                          background: 'var(--color-secondary)',
                          border: '1px solid var(--color-border)',
                          borderRadius: 'var(--radius-sm)',
                          boxShadow: '0px 4px 22px 0px rgba(116, 119, 122, 0.20)',
                          zIndex: 101,
                          padding: 8
                        }}>
                          <button
                            onClick={() => handleProjectSelect(null)}
                            style={{
                              display: 'block',
                              width: '100%',
                              padding: '6px 8px',
                              background: selectedProject === null ? 'var(--color-light)' : 'transparent',
                              border: 'none',
                              borderRadius: 4,
                              cursor: 'pointer',
                              textAlign: 'left',
                              fontSize: 13,
                              color: 'var(--color-accent)'
                            }}
                          >
                            None
                          </button>
                          {projects.map((project) => (
                            <button
                              key={project.id}
                              onClick={() => handleProjectSelect(project.id)}
                              style={{
                                display: 'block',
                                width: '100%',
                                padding: '6px 8px',
                                background: selectedProject === project.id ? 'var(--color-light)' : 'transparent',
                                border: 'none',
                                borderRadius: 4,
                                cursor: 'pointer',
                                textAlign: 'left',
                                fontSize: 13,
                                color: 'var(--color-accent)',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis'
                              }}
                            >
                              {project.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div style={{ height: 1, background: 'var(--color-border)', margin: '6px 0' }} />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <button 
                      className="option-button"
                      onClick={handleCreateAgent}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 8px',
                        background: 'var(--color-light)',
                        border: 'none',
                        borderRadius: 6,
                        cursor: 'pointer',
                        width: '100%',
                        textAlign: 'left'
                      }}
                    >
                      <div style={{ width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <rect x="4" y="1" width="12" height="9" rx="5" stroke="#1D163D" strokeWidth="1"/>
                          <rect x="2" y="12" width="16" height="7" rx="5" stroke="#1D163D" strokeWidth="1"/>
                          <rect x="7" y="5" width="2" height="2" rx="1" fill="#1D163D"/>
                          <rect x="11" y="5" width="2" height="2" rx="1" fill="#1D163D"/>
                        </svg>
                      </div>
                      <span style={{ fontSize: 14, fontWeight: 400, lineHeight: '100%', letterSpacing: '-0.14px', color: 'var(--color-accent)' }}>Create an Agent</span>
                    </button>
                    <button 
                      className="option-button"
                      onClick={handleConnectorSelect}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 8px',
                        background: 'transparent',
                        border: 'none',
                        borderRadius: 6,
                        cursor: 'pointer',
                        width: '100%',
                        textAlign: 'left'
                      }}
                    >
                      <img src={`${BASE}/icons/route.svg`} alt="connectors" style={{ width: 20, height: 20 }} />
                      <span style={{ fontSize: 14, fontWeight: 400, lineHeight: '100%', letterSpacing: '-0.14px', color: 'rgba(117, 120, 122, 0.5)' }}>Add Connectors</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
        <span className="copyright">© 2026 Accenture. All rights reserved.</span>
      </main>
      {showChatOptions && (
        <div 
          onClick={() => {
            setShowChatOptions(false);
            setShowProjectDropdown(false);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99,
            background: 'transparent'
          }}
        />
      )}
    </Layout>
  );
}