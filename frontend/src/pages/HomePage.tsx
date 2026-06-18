import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, get_user_profile, get_projects, get_chats, create_chat, get_notification_count } from '../api-client';
import type { UserProfileResponse, ProjectResponse, ChatResponse } from '../types';

export default function HomePage() {
  const navigate = useNavigate();
  const [userProfile, setUserProfile] = useState<UserProfileResponse | null>(null);
  const [recentProjects, setRecentProjects] = useState<ProjectResponse[]>([]);
  const [recentChats, setRecentChats] = useState<ChatResponse[]>([]);
  const [notificationCount, setNotificationCount] = useState(0);
  const [chatInput, setChatInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [showChatActions, setShowChatActions] = useState(false);
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [profile, projects, chats, notifCount] = await Promise.all([
          get_user_profile(),
          get_projects({ page_size: 3, sort_by: 'updated_at', order: 'desc' }),
          get_chats({ page_size: 3 }),
          get_notification_count(),
        ]);
        setUserProfile(profile);
        setRecentProjects(projects.items);
        setRecentChats(chats.items);
        setNotificationCount(notifCount.unread_count);
      } catch (e) {
        setError((e as Error).message);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setShowChatActions(false);
        setShowProjectDropdown(false);
      }
    };
    if (showChatActions) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showChatActions]);

  const handleNewChat = async () => {
    try {
      const chat = await create_chat({});
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim() || sending) return;
    setSending(true);
    try {
      const chat = await create_chat({ 
        initial_message: chatInput,
        project_id: selectedProjectId || undefined,
      });
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSending(false);
    }
  };

  const handleShowChatActions = () => {
    setShowChatActions(!showChatActions);
    setShowProjectDropdown(false);
  };

  const handleFileAttach = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      setAttachedFiles(prev => [...prev, ...Array.from(files)]);
    }
    setShowChatActions(false);
  };

  const handleProjectSelect = (projectId: string | null) => {
    setSelectedProjectId(projectId);
    setShowProjectDropdown(false);
  };

  const handleCreateAgent = () => {
    setShowChatActions(false);
    navigate('/agents/create');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const libraryCards = [
    {
      id: 1,
      icon: 'dataflow-01.svg',
      text: 'Identify the <span class="bold">next best move</span> for your client and account',
    },
    {
      id: 2,
      icon: 'stars-01.svg',
      text: 'Surface <span class="bold">white-space and growth opportunities</span>',
    },
    {
      id: 3,
      icon: 'dataflow-01.svg',
      text: 'Identify <span class="bold">next-wave reinvention opportunities</span> in client processes',
    },
  ];

  return (
    <Layout
      userProfile={userProfile}
      notificationCount={notificationCount}
      recentProjects={recentProjects}
      recentChats={recentChats}
      onNewChat={handleNewChat}
      onCreateProject={() => navigate('/projects')}
    >
      <div className="home-page">
        <div className="home-background">
          <div className="bg-ellipse bg-ellipse-1" />
          <div className="bg-ellipse bg-ellipse-2" />
          <div className="bg-ellipse bg-ellipse-3" />
          <div className="bg-ellipse bg-ellipse-4" />
          <div className="bg-ellipse bg-ellipse-5" />
          <div className="bg-gradient bg-gradient-1" />
          <div className="bg-gradient bg-gradient-2" />
          <div className="bg-bubble-group">
            <div className="bubble bubble-large" />
            <div className="bubble bubble-medium" />
            <div className="bubble bubble-small" />
          </div>
        </div>

        {error && (
          <div className="error-banner">
            <span>{error}</span>
            <button onClick={() => setError(null)}>×</button>
          </div>
        )}

        <div className="home-content">
          <div className="hero-section">
            <div className="hero-title">
              <span className="gradient-text">Reinvent</span>
              <span className="hero-subtitle">What's Next.</span>
            </div>
            <div className="library-link" onClick={() => navigate('/marketplace')}>
              <span>Library</span>
              <img src={`${BASE}/icons/arrow-3.svg`} alt="arrow" style={{ width: 14, height: 14 }} />
            </div>
          </div>

          <div className="library-cards">
            {libraryCards.map((card) => (
              <div key={card.id} className="library-card">
                <div className="card-border" />
                <div className="card-content">
                  <div className="card-icon">
                    <img src={`${BASE}/icons/${card.icon}`} alt="" style={{ width: 31, height: 29 }} />
                  </div>
                  <div className="card-text" dangerouslySetInnerHTML={{ __html: card.text }} />
                </div>
              </div>
            ))}
          </div>

          <div className="carousel-dots">
            <div className="dot active" />
            <div className="dot" />
            <div className="dot" />
          </div>

          <div className="chat-input-section">
            <div className="chat-box">
              <div className="chat-top">
                <input
                  type="text"
                  placeholder="I am looking for help with reinvention journey to create a strategic roadmap with a journey plan"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                />
              </div>
              <div className="chat-bottom">
                <div className="chat-left">
                  <button className="chat-pill">
                    <span>Agent</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" style={{ width: 12, height: 12 }} />
                  </button>
                  <button className="chat-pill">
                    <span>Auto</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" style={{ width: 12, height: 12 }} />
                  </button>
                </div>
                <div className="chat-right" style={{ position: 'relative' }}>
                  <button 
                    className="chat-action-btn" 
                    onClick={handleShowChatActions}
                    style={{ border: '1px solid var(--color-accent)' }}
                  >
                    <img src={`${BASE}/icons/plus.svg`} alt="add" style={{ width: 16, height: 16 }} />
                  </button>
                  <button className="chat-action-btn">
                    <img src={`${BASE}/icons/microphone-01.svg`} alt="voice" style={{ width: 16, height: 16 }} />
                  </button>
                  <button
                    className="chat-action-btn"
                    onClick={handleSendMessage}
                    disabled={sending || !chatInput.trim()}
                    style={{ background: 'linear-gradient(134deg, #46AFB8 0%, #D9A439 100%)', border: 'none' }}
                  >
                    <img src={`${BASE}/icons/arrow-3.svg`} alt="send" style={{ width: 12, height: 12, transform: 'rotate(-90deg)', filter: 'brightness(0) invert(1)' }} />
                  </button>

                  {showChatActions && (
                    <div 
                      ref={panelRef}
                      className="chat-actions-panel"
                      style={{
                        position: 'absolute',
                        bottom: '100%',
                        right: 0,
                        width: '240px',
                        background: 'var(--color-secondary)',
                        border: '1px solid var(--color-border)',
                        borderRadius: '8px',
                        boxShadow: '0 4px 22px 0 rgba(116, 119, 122, 0.20)',
                        zIndex: 100,
                        padding: '12px',
                        marginBottom: '8px',
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <button 
                          className="action-button"
                          onClick={handleFileAttach}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '6px 8px',
                            background: 'transparent',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            width: '100%',
                            textAlign: 'left',
                          }}
                        >
                          <img src={`${BASE}/icons/paperclip.svg`} alt="attach" style={{ width: 20, height: 20 }} />
                          <span style={{ fontFamily: 'var(--font-family)', fontSize: '14px', fontWeight: 400, color: 'var(--color-primary)', letterSpacing: '-0.14px' }}>Add files or photos</span>
                        </button>

                        <div style={{ position: 'relative' }}>
                          <button 
                            className="action-button"
                            onClick={() => setShowProjectDropdown(!showProjectDropdown)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              padding: '6px 8px',
                              background: 'transparent',
                              border: 'none',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              width: '100%',
                              textAlign: 'left',
                            }}
                          >
                            <img src={`${BASE}/icons/container-6.svg`} alt="project" style={{ width: 20, height: 20 }} />
                            <span style={{ fontFamily: 'var(--font-family)', fontSize: '14px', fontWeight: 400, color: 'var(--color-primary)', letterSpacing: '-0.14px', flex: 1 }}>Add to project</span>
                            <img 
                              src={`${BASE}/icons/chevron-down.svg`} 
                              alt="expand" 
                              style={{ width: 20, height: 20, transform: 'rotate(-90deg)' }} 
                            />
                          </button>
                          
                          {showProjectDropdown && (
                            <div 
                              className="project-dropdown"
                              style={{
                                position: 'absolute',
                                left: '100%',
                                top: 0,
                                marginLeft: '4px',
                                width: '200px',
                                background: 'var(--color-secondary)',
                                border: '1px solid var(--color-border)',
                                borderRadius: '8px',
                                boxShadow: '0 4px 22px 0 rgba(116, 119, 122, 0.20)',
                                padding: '8px',
                                zIndex: 101,
                              }}
                            >
                              <button
                                onClick={() => handleProjectSelect(null)}
                                style={{
                                  display: 'block',
                                  width: '100%',
                                  padding: '8px',
                                  background: selectedProjectId === null ? 'var(--color-light)' : 'transparent',
                                  border: 'none',
                                  borderRadius: '4px',
                                  cursor: 'pointer',
                                  textAlign: 'left',
                                  fontSize: '14px',
                                  color: 'var(--color-primary)',
                                }}
                              >
                                None
                              </button>
                              {recentProjects.map((project) => (
                                <button
                                  key={project.id}
                                  onClick={() => handleProjectSelect(project.id)}
                                  style={{
                                    display: 'block',
                                    width: '100%',
                                    padding: '8px',
                                    background: selectedProjectId === project.id ? 'var(--color-light)' : 'transparent',
                                    border: 'none',
                                    borderRadius: '4px',
                                    cursor: 'pointer',
                                    textAlign: 'left',
                                    fontSize: '14px',
                                    color: 'var(--color-primary)',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {project.name}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <div style={{ height: '1px', background: 'var(--color-border)', margin: '6px 0' }} />

                        <button 
                          className="action-button"
                          onClick={handleCreateAgent}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '6px 8px',
                            background: 'var(--color-light)',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            width: '100%',
                            textAlign: 'left',
                          }}
                        >
                          <div style={{ width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                              <rect x="4" y="1" width="12" height="9" rx="5" stroke="var(--color-accent)" strokeWidth="1"/>
                              <rect x="2" y="12" width="16" height="7" rx="5" stroke="var(--color-accent)" strokeWidth="1"/>
                              <rect x="7" y="5" width="2" height="2" rx="1" fill="var(--color-accent)"/>
                              <rect x="11" y="5" width="2" height="2" rx="1" fill="var(--color-accent)"/>
                            </svg>
                          </div>
                          <span style={{ fontFamily: 'var(--font-family)', fontSize: '14px', fontWeight: 400, color: 'var(--color-accent)', letterSpacing: '-0.14px' }}>Create an Agent</span>
                        </button>

                        <button 
                          className="action-button"
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '6px 8px',
                            background: 'transparent',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            width: '100%',
                            textAlign: 'left',
                            opacity: 0.5,
                          }}
                          disabled
                        >
                          <img src={`${BASE}/icons/route.svg`} alt="connectors" style={{ width: 20, height: 20 }} />
                          <span style={{ fontFamily: 'var(--font-family)', fontSize: '14px', fontWeight: 400, color: 'var(--color-primary)', letterSpacing: '-0.14px' }}>Add Connectors</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              {attachedFiles.length > 0 && (
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '8px' }}>
                  {attachedFiles.map((file, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '4px 8px', background: 'var(--color-light)', borderRadius: '4px', fontSize: '12px' }}>
                      <span>{file.name}</span>
                      <button 
                        onClick={() => setAttachedFiles(prev => prev.filter((_, i) => i !== idx))}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '14px', color: 'var(--color-primary)' }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFileChange}
              style={{ display: 'none' }}
              accept=".pdf,.docx,.csv,.txt,image/*"
            />
          </div>
        </div>

        <div className="home-footer">
          © 2026 Accenture. All rights reserved.
        </div>
      </div>
    </Layout>
  );
}