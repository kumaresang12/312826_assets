import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, get_dashboard_stats, get_projects, get_chats, get_user_profile, create_chat } from '../api-client';
import type { DashboardStatsResponse, ProjectResponse, ChatResponse, UserProfileResponse } from '../types';

export default function HomePage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [chats, setChats] = useState<ChatResponse[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfileResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showChatOptions, setShowChatOptions] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const [showConnectors, setShowConnectors] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [statsRes, projectsRes, chatsRes, profileRes] = await Promise.all([
          get_dashboard_stats(),
          get_projects({ page_size: 5 }),
          get_chats({ page_size: 5 }),
          get_user_profile()
        ]);
        setStats(statsRes);
        setProjects(projectsRes.items);
        setChats(chatsRes.items);
        setUserProfile(profileRes);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const chat = await create_chat({ initial_message: chatInput, project_id: selectedProjectId });
      navigate(`/chats/${chat.id}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileUpload = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.accept = '.pdf,.docx,.csv,.txt,image/*';
    input.onchange = () => {
      setShowChatOptions(false);
    };
    input.click();
  };

  const handleProjectSelect = (projectId: string | null) => {
    setSelectedProjectId(projectId);
    setShowProjectDropdown(false);
  };

  const handleConnectorSelect = () => {
    setShowConnectors(!showConnectors);
  };

  const handleCreateAgent = () => {
    setShowChatOptions(false);
    navigate('/agents/create');
  };

  return (
    <Layout projects={projects} chats={chats} userProfile={userProfile}>
      <div className="home-content">
        <div className="home-bg-effects">
          <div className="bg-ellipse bg-ellipse-1" />
          <div className="bg-ellipse bg-ellipse-2" />
          <div className="bg-ellipse bg-ellipse-3" />
          <div className="bg-ellipse bg-ellipse-4" />
          <div className="bg-ellipse bg-ellipse-5" />
        </div>
        {error && <div className="error-banner" style={{ background: '#fee', color: '#c00', padding: '12px 16px', borderRadius: 8, marginBottom: 16 }}>{error}</div>}
        {isLoading ? (
          <div className="hero-section">
            <div style={{ color: 'var(--color-primary)' }}>Loading...</div>
          </div>
        ) : (
          <div className="hero-section">
            <div className="hero-title-container">
              <h1 className="hero-title">Reinvent</h1>
              <span className="hero-subtitle">What's Next.</span>
              <a className="hero-library-link" href="#">
                <span className="hero-library-text">Library</span>
                <img src={`${BASE}/icons/arrow-3.svg`} alt="Arrow" className="hero-library-arrow" />
              </a>
            </div>
            <div className="feature-cards">
              <div className="feature-card">
                <img src={`${BASE}/icons/dataflow-01.svg`} alt="Dataflow" className="feature-card-icon" />
                <p className="feature-card-text">
                  Identify the <strong>next best move</strong> for your client and account
                </p>
              </div>
              <div className="feature-card">
                <img src={`${BASE}/icons/stars-01.svg`} alt="Stars" className="feature-card-icon" />
                <p className="feature-card-text">
                  Surface <strong>white-space and growth opportunities</strong>
                </p>
              </div>
              <div className="feature-card">
                <img src={`${BASE}/icons/dataflow-01.svg`} alt="Dataflow" className="feature-card-icon" />
                <p className="feature-card-text">
                  Identify <strong>next-wave reinvention opportunities</strong> in client processes
                </p>
              </div>
            </div>
            <div className="carousel-dots">
              <span className="carousel-dot active" />
              <span className="carousel-dot" />
              <span className="carousel-dot" />
            </div>
            <div className="chat-input-section">
              <form className="chat-input-container" onSubmit={handleChatSubmit}>
                <div className="chat-input-top">
                  <input
                    type="text"
                    className="chat-input-field"
                    placeholder="Ask anything..."
                    value={chatInput}
                    onChange={e => setChatInput(e.target.value)}
                  />
                </div>
                <div className="chat-input-bottom">
                  <div className="chat-input-left">
                    <div className="chat-input-tag">
                      <span className="chat-input-tag-text">Agent</span>
                      <img src={`${BASE}/icons/chevron-down.svg`} alt="Chevron" className="chat-input-tag-icon" />
                    </div>
                    <div className="chat-input-tag">
                      <span className="chat-input-tag-text">Auto</span>
                      <img src={`${BASE}/icons/chevron-down.svg`} alt="Chevron" className="chat-input-tag-icon" />
                    </div>
                  </div>
                  <div className="chat-input-right">
                    <div style={{ position: 'relative' }}>
                      <button 
                        type="button" 
                        className="chat-input-btn chat-input-btn-add" 
                        aria-label="Add attachment"
                        onClick={() => setShowChatOptions(!showChatOptions)}
                        style={{ border: '1px solid var(--color-accent)' }}
                      >
                        <img src={`${BASE}/icons/plus.svg`} alt="Plus" />
                      </button>
                      {showChatOptions && (
                        <div className="chat-options-panel">
                          <div className="chat-option-button" onClick={handleFileUpload}>
                            <img src={`${BASE}/icons/paperclip.svg`} alt="Attach" style={{ width: 20, height: 20 }} />
                            <span>Add files or photos</span>
                          </div>
                          <div 
                            className="chat-option-button" 
                            onClick={() => setShowProjectDropdown(!showProjectDropdown)}
                            style={{ position: 'relative' }}
                          >
                            <img src={`${BASE}/icons/container-6.svg`} alt="Project" style={{ width: 20, height: 20 }} />
                            <span style={{ flex: 1 }}>Add to project</span>
                            <img 
                              src={`${BASE}/icons/chevron-down.svg`} 
                              alt="Expand" 
                              style={{ width: 20, height: 20, transform: showProjectDropdown ? 'rotate(180deg)' : 'rotate(-90deg)' }} 
                            />
                            {showProjectDropdown && (
                              <div className="chat-options-project-dropdown">
                                <div 
                                  className="chat-option-project-item"
                                  onClick={(e) => { e.stopPropagation(); handleProjectSelect(null); }}
                                  style={{ fontWeight: selectedProjectId === null ? 500 : 400 }}
                                >
                                  None
                                </div>
                                {projects.map(p => (
                                  <div 
                                    key={p.id} 
                                    className="chat-option-project-item"
                                    onClick={(e) => { e.stopPropagation(); handleProjectSelect(p.id); }}
                                    style={{ fontWeight: selectedProjectId === p.id ? 500 : 400 }}
                                  >
                                    {p.name}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                          <div className="chat-options-divider" />
                          <div className="chat-option-button chat-option-button-active" onClick={handleCreateAgent}>
                            <div className="chat-option-agent-icon">
                              <div className="agent-icon-top" />
                              <div className="agent-icon-bottom" />
                            </div>
                            <span style={{ color: 'var(--color-accent)' }}>Create an Agent</span>
                          </div>
                          <div className="chat-option-button" onClick={handleConnectorSelect}>
                            <img src={`${BASE}/icons/route.svg`} alt="Connectors" style={{ width: 20, height: 20, opacity: 0.5 }} />
                            <span style={{ color: 'rgba(117, 120, 122, 0.5)' }}>Add Connectors</span>
                          </div>
                        </div>
                      )}
                    </div>
                    <button type="button" className="chat-input-btn" aria-label="Voice input">
                      <img src={`${BASE}/icons/microphone-01.svg`} alt="Microphone" />
                    </button>
                    <button type="submit" className="chat-input-btn chat-input-btn-submit" disabled={isSubmitting} aria-label="Send message">
                      <img src={`${BASE}/icons/arrow-3.svg`} alt="Send" style={{ transform: 'rotate(-90deg)' }} />
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}
        <span className="footer-copyright">© 2026 Accenture. All rights reserved.</span>
      </div>
      {showChatOptions && (
        <div 
          className="chat-options-backdrop" 
          onClick={() => { setShowChatOptions(false); setShowProjectDropdown(false); }}
        />
      )}
      <style>{`
        .chat-options-backdrop {
          position: fixed;
          inset: 0;
          z-index: 99;
        }
        .chat-options-panel {
          position: absolute;
          bottom: 100%;
          right: 0;
          width: 240px;
          background: var(--color-secondary);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          box-shadow: 0px 4px 22px 0px rgba(116, 119, 122, 0.2);
          z-index: 100;
          padding: var(--space-3);
          margin-bottom: var(--space-2);
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .chat-option-button {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          padding: 6px 8px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 14px;
          font-weight: 400;
          color: var(--color-primary);
          line-height: 100%;
          letter-spacing: -0.14px;
          transition: background 0.15s ease;
        }
        .chat-option-button:hover {
          background: rgba(0, 0, 0, 0.02);
        }
        .chat-option-button-active {
          background: var(--color-light);
        }
        .chat-option-button-active:hover {
          background: var(--color-light);
        }
        .chat-options-divider {
          height: 1px;
          background: var(--color-border);
          margin: 6px 0;
        }
        .chat-option-agent-icon {
          width: 20px;
          height: 20px;
          position: relative;
        }
        .agent-icon-top {
          position: absolute;
          top: 1px;
          left: 4px;
          width: 12px;
          height: 9px;
          border: 1px solid var(--color-accent);
          border-radius: 5px;
        }
        .agent-icon-top::before {
          content: '';
          position: absolute;
          top: 4px;
          left: 3px;
          width: 2px;
          height: 2px;
          background: var(--color-accent);
          border-radius: 1px;
        }
        .agent-icon-top::after {
          content: '';
          position: absolute;
          top: 4px;
          right: 3px;
          width: 2px;
          height: 2px;
          background: var(--color-accent);
          border-radius: 1px;
        }
        .agent-icon-bottom {
          position: absolute;
          bottom: 1px;
          left: 2px;
          width: 16px;
          height: 7px;
          border: 1px solid var(--color-accent);
          border-radius: 5px;
        }
        .chat-options-project-dropdown {
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          background: var(--color-secondary);
          border: 1px solid var(--color-border);
          border-radius: 6px;
          box-shadow: 0px 4px 12px 0px rgba(0, 0, 0, 0.1);
          z-index: 101;
          margin-top: 4px;
          max-height: 200px;
          overflow-y: auto;
        }
        .chat-option-project-item {
          padding: 8px 12px;
          font-size: 14px;
          color: var(--color-primary);
          cursor: pointer;
          transition: background 0.15s ease;
        }
        .chat-option-project-item:hover {
          background: var(--color-light);
        }
        .chat-input-btn-submit {
          background: linear-gradient(134deg, var(--color-teal-start) 0%, var(--color-gold-end) 100%);
          border: none !important;
        }
        .chat-input-btn-submit img {
          filter: brightness(0) invert(1);
        }
      `}</style>
    </Layout>
  );
}