import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, get_dashboard_stats, get_projects, get_chats, create_chat } from '../api-client';
import type { DashboardStatsResponse, ProjectResponse, ChatResponse } from '../types';
export default function HomePage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [recentProjects, setRecentProjects] = useState<ProjectResponse[]>([]);
  const [recentChats, setRecentChats] = useState<ChatResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showChatActions, setShowChatActions] = useState(false);
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [statsRes, projectsRes, chatsRes] = await Promise.all([
          get_dashboard_stats(),
          get_projects({ page_size: 5 }),
          get_chats({ page_size: 5 })
        ]);
        setStats(statsRes);
        setRecentProjects(projectsRes.items);
        setRecentChats(chatsRes.items);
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
    setIsSubmitting(true);
    try {
      const chat = await create_chat({});
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };
  const handleChatSubmit = async () => {
    if (!chatInput.trim()) return;
    setIsSubmitting(true);
    try {
      const chat = await create_chat({ initial_message: chatInput, project_id: selectedProjectId });
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleChatSubmit();
    }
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
  const handleProjectSelect = (projectId: string) => {
    setSelectedProjectId(projectId);
    setShowProjectDropdown(false);
    setShowChatActions(false);
  };
  const handleCreateAgent = () => {
    setShowChatActions(false);
    navigate('/agents/create');
  };
  const handleAddConnector = () => {
    setShowChatActions(false);
  };
  return (
    <Layout
      recentProjects={recentProjects.map(p => ({ id: p.id, name: p.name }))}
      recentChats={recentChats.map(c => ({ id: c.id, title: c.title }))}
      onNewChat={handleNewChat}
    >
      <div className="home-content">
        <div className="home-bg">
          <div className="bg-ellipse bg-ellipse-1" />
          <div className="bg-ellipse bg-ellipse-2" />
          <div className="bg-ellipse bg-ellipse-3" />
          <div className="bg-ellipse bg-ellipse-4" />
          <div className="bg-ellipse bg-ellipse-5" />
        </div>
        <div className="hero-orb">
          <div className="orb-glow" />
          <div className="orb-white" />
          <div className="orb-inner" />
          <div className="orb-bubbles">
            <div className="bubble-1" />
            <div className="bubble-2" />
            <div className="bubble-3" />
            <div className="bubble-4" />
            <div className="bubble-ring-1" />
            <div className="bubble-ring-2" />
            <div className="bubble-dot" />
          </div>
        </div>
        {error && (
          <div style={{ position: 'absolute', top: 100, left: '50%', transform: 'translateX(-50%)', background: '#fee', padding: '12px 24px', borderRadius: 8, color: '#c00', zIndex: 100 }}>
            {error}
            <button onClick={() => setError(null)} style={{ marginLeft: 12, background: 'none', border: 'none', cursor: 'pointer' }}>×</button>
          </div>
        )}
        {isLoading ? (
          <div style={{ position: 'relative', zIndex: 1 }}>Loading...</div>
        ) : (
          <>
            <div className="hero-section">
              <div className="hero-title">
                <span className="hero-reinvent">Reinvent</span>
                <span className="hero-subtitle">What's Next.</span>
              </div>
              <a href="#" className="library-link" onClick={(e) => { e.preventDefault(); navigate('/library'); }}>
                <span className="library-link-text">Library</span>
                <img src={`${BASE}/icons/arrow-3.svg`} alt="Arrow" className="library-link-arrow" />
              </a>
            </div>
            <div className="library-cards">
              <div className="library-card" onClick={() => navigate('/library/next-move')}>
                <div className="library-card-border" />
                <div className="library-card-content">
                  <img src={`${BASE}/icons/dataflow-01.svg`} alt="Dataflow" className="library-card-icon" />
                  <p className="library-card-text">
                    Identify the <strong>next best move</strong> for your client and account
                  </p>
                </div>
              </div>
              <div className="library-card" onClick={() => navigate('/library/white-space')}>
                <div className="library-card-border" />
                <div className="library-card-content">
                  <img src={`${BASE}/icons/stars-01.svg`} alt="Stars" className="library-card-icon" />
                  <p className="library-card-text">
                    Surface <strong>white-space and growth opportunities</strong>
                  </p>
                </div>
              </div>
              <div className="library-card" onClick={() => navigate('/library/reinvention')}>
                <div className="library-card-border" />
                <div className="library-card-content">
                  <img src={`${BASE}/icons/dataflow-01.svg`} alt="Dataflow" className="library-card-icon" />
                  <p className="library-card-text">
                    Identify <strong>next-wave reinvention opportunities</strong> in client processes
                  </p>
                </div>
              </div>
            </div>
            <div className="carousel-dots">
              <span className="carousel-dot active" />
              <span className="carousel-dot" />
              <span className="carousel-dot" />
            </div>
            <div className="chat-input-wrapper">
              <div className="chat-box">
                <div className="chat-box-top">
                  <input
                    type="text"
                    className="chat-box-input"
                    placeholder="Ask anything..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={isSubmitting}
                  />
                </div>
                {attachedFiles.length > 0 && (
                  <div className="attached-files">
                    {attachedFiles.map((file, idx) => (
                      <span key={idx} className="attached-file-tag">
                        {file.name}
                        <button onClick={() => setAttachedFiles(prev => prev.filter((_, i) => i !== idx))}>×</button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="chat-box-bottom">
                  <div className="chat-box-left">
                    <button className="chat-dropdown">
                      Agent
                      <img src={`${BASE}/icons/chevron-down.svg`} alt="Chevron" />
                    </button>
                    <button className="chat-dropdown">
                      Auto
                      <img src={`${BASE}/icons/chevron-down.svg`} alt="Chevron" />
                    </button>
                  </div>
                  <div className="chat-box-right" style={{ position: 'relative' }}>
                    <button
                      className="chat-action-btn"
                      aria-label="Add"
                      onClick={() => setShowChatActions(!showChatActions)}
                      style={{ border: showChatActions ? '1px solid var(--color-accent)' : undefined }}
                    >
                      <img src={`${BASE}/icons/plus.svg`} alt="Add" />
                    </button>
                    {showChatActions && (
                      <div className="chat-actions-panel" ref={panelRef}>
                        <input
                          type="file"
                          ref={fileInputRef}
                          onChange={handleFileChange}
                          style={{ display: 'none' }}
                          multiple
                        />
                        <button className="action-button" onClick={handleFileAttach}>
                          <img src={`${BASE}/icons/paperclip.svg`} alt="Paperclip" style={{ width: 20, height: 20 }} />
                          <span>Add files or photos</span>
                        </button>
                        <div className="project-dropdown">
                          <button
                            className="action-button"
                            onClick={() => setShowProjectDropdown(!showProjectDropdown)}
                          >
                            <img src={`${BASE}/icons/container-6.svg`} alt="Project" style={{ width: 20, height: 20 }} />
                            <span>Add to project</span>
                            <img
                              src={`${BASE}/icons/chevron-down.svg`}
                              alt="Chevron"
                              style={{ width: 20, height: 20, marginLeft: 'auto', transform: showProjectDropdown ? 'rotate(180deg)' : 'rotate(-90deg)' }}
                            />
                          </button>
                          {showProjectDropdown && (
                            <div className="project-dropdown-list">
                              {recentProjects.map(p => (
                                <button
                                  key={p.id}
                                  className={`project-dropdown-item ${selectedProjectId === p.id ? 'selected' : ''}`}
                                  onClick={() => handleProjectSelect(p.id)}
                                >
                                  {p.name}
                                </button>
                              ))}
                              {recentProjects.length === 0 && (
                                <span className="project-dropdown-empty">No projects available</span>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="action-divider" />
                        <button className="action-button action-button-highlight" onClick={handleCreateAgent}>
                          <div className="agent-icon">
                            <div className="agent-icon-top" />
                            <div className="agent-icon-bottom" />
                            <div className="agent-icon-eye agent-icon-eye-left" />
                            <div className="agent-icon-eye agent-icon-eye-right" />
                          </div>
                          <span>Create an Agent</span>
                        </button>
                        <button className="action-button action-button-disabled" onClick={handleAddConnector}>
                          <img src={`${BASE}/icons/route.svg`} alt="Route" style={{ width: 20, height: 20, opacity: 0.5 }} />
                          <span style={{ opacity: 0.5 }}>Add Connectors</span>
                        </button>
                      </div>
                    )}
                    <button className="chat-action-btn" aria-label="Microphone">
                      <img src={`${BASE}/icons/microphone-01.svg`} alt="Microphone" />
                    </button>
                    <button className="chat-action-btn chat-send-btn" onClick={handleChatSubmit} disabled={isSubmitting} aria-label="Send">
                      <img src={`${BASE}/icons/arrow-3.svg`} alt="Send" style={{ transform: 'rotate(-90deg)' }} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
    </Layout>
  );
}