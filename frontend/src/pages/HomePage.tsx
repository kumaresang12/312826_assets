import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, get_dashboard_stats, create_chat, get_projects } from '../api-client';
import type { DashboardStatsResponse, ChatCreateRequest, ProjectResponse } from '../types';

export default function HomePage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isActionMenuOpen, setIsActionMenuOpen] = useState(false);
  const [isProjectDropdownOpen, setIsProjectDropdownOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const actionMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, projectsRes] = await Promise.all([
          get_dashboard_stats(),
          get_projects({ page_size: 10 })
        ]);
        setStats(statsRes);
        setProjects(projectsRes.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(event.target as Node)) {
        setIsActionMenuOpen(false);
        setIsProjectDropdownOpen(false);
      }
    };
    if (isActionMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isActionMenuOpen]);

  const handleChatSubmit = async () => {
    if (!chatInput.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const chatData: ChatCreateRequest = {
        initial_message: chatInput.trim(),
        project_id: selectedProjectId || undefined
      };
      const newChat = await create_chat(chatData);
      navigate(`/chats/${newChat.id}`);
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

  const handleLibraryClick = () => {
    navigate('/marketplace');
  };

  const handleActionMenuToggle = () => {
    setIsActionMenuOpen(!isActionMenuOpen);
    if (isActionMenuOpen) {
      setIsProjectDropdownOpen(false);
    }
  };

  const handleFileUpload = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.onchange = () => {
      setIsActionMenuOpen(false);
    };
    input.click();
  };

  const handleProjectSelect = (projectId: string) => {
    setSelectedProjectId(projectId);
    setIsProjectDropdownOpen(false);
    setIsActionMenuOpen(false);
  };

  const handleCreateAgent = () => {
    setIsActionMenuOpen(false);
    navigate('/agents/create');
  };

  if (error) {
    return (
      <Layout>
        <div className="home-content">
          <div style={{ textAlign: 'center', padding: 'var(--space-8)' }}>
            <p style={{ color: 'var(--color-error)', marginBottom: 'var(--space-4)' }}>{error}</p>
            <button onClick={() => window.location.reload()}>Retry</button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="home-content">
        <div className="home-background">
          <div className="bg-ellipse bg-ellipse-1" />
          <div className="bg-ellipse bg-ellipse-2" />
          <div className="bg-ellipse bg-ellipse-3" />
          <div className="bg-ellipse bg-ellipse-4" />
          <div className="bg-ellipse bg-ellipse-5" />
          <div className="bg-ellipse bg-ellipse-6" />
        </div>

        <div className="hero-visual">
          <div className="hero-orb-container">
            <div className="hero-orb-outer" />
            <div className="hero-orb-inner-bg" />
            <div className="hero-orb-glow" />
            <div className="hero-orb-white" />
          </div>
          <div className="hero-bubbles">
            <div className="hero-bubble hero-bubble-1" />
            <div className="hero-bubble hero-bubble-2" />
            <div className="hero-bubble hero-bubble-3" />
            <div className="hero-bubble hero-bubble-4" />
          </div>
          <div className="hero-sparkle" />
        </div>

        <div className="main-content-area">
          <div className="hero-section">
            <div className="hero-title-row">
              <h1 className="hero-title">Reinvent</h1>
              <span className="hero-subtitle">What's Next.</span>
            </div>
          </div>

          <div className="library-link" onClick={handleLibraryClick}>
            <span className="library-link-text">Library</span>
            <img src={`${BASE}/icons/arrow-3.svg`} alt="Arrow" className="library-link-arrow" />
          </div>

          <div className="feature-cards">
            <div className="feature-card">
              <img src={`${BASE}/icons/dataflow-01.svg`} alt="Dataflow" className="feature-card-icon" />
              <div className="feature-card-content">
                <p className="feature-card-text">
                  Identify the <strong>next best move</strong> for your client and account
                </p>
              </div>
            </div>
            <div className="feature-card">
              <img src={`${BASE}/icons/stars-01.svg`} alt="Stars" className="feature-card-icon" />
              <div className="feature-card-content">
                <p className="feature-card-text">
                  Surface <strong>white-space and growth opportunities</strong>
                </p>
              </div>
            </div>
            <div className="feature-card">
              <img src={`${BASE}/icons/dataflow-01.svg`} alt="Dataflow" className="feature-card-icon" />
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

          <div className="chat-input-wrapper">
            <div className="chat-box" style={{ position: 'relative' }}>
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
              <div className="chat-box-bottom">
                <div className="chat-box-left">
                  <button className="chat-dropdown">
                    <span className="chat-dropdown-text">Agent</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="Dropdown" className="chat-dropdown-icon" />
                  </button>
                  <button className="chat-dropdown">
                    <span className="chat-dropdown-text">Auto</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="Dropdown" className="chat-dropdown-icon" />
                  </button>
                </div>
                <div className="chat-box-right" style={{ position: 'relative' }} ref={actionMenuRef}>
                  <button 
                    className="chat-action-btn" 
                    title="Add attachment"
                    onClick={handleActionMenuToggle}
                    style={{ borderColor: isActionMenuOpen ? 'var(--color-accent)' : 'var(--color-border)' }}
                  >
                    <img src={`${BASE}/icons/plus.svg`} alt="Add" />
                  </button>
                  {isActionMenuOpen && (
                    <div className="action-menu">
                      <div className="action-menu-item" onClick={handleFileUpload}>
                        <img src={`${BASE}/icons/paperclip.svg`} alt="Attach" style={{ width: 20, height: 20 }} />
                        <span>Add files or photos</span>
                      </div>
                      <div 
                        className="action-menu-item" 
                        onClick={() => setIsProjectDropdownOpen(!isProjectDropdownOpen)}
                        style={{ position: 'relative' }}
                      >
                        <img src={`${BASE}/icons/container-6.svg`} alt="Project" style={{ width: 20, height: 20 }} />
                        <span style={{ flex: 1 }}>Add to project</span>
                        <img 
                          src={`${BASE}/icons/chevron-down.svg`} 
                          alt="Expand" 
                          style={{ width: 20, height: 20, transform: 'rotate(-90deg)' }} 
                        />
                      </div>
                      {isProjectDropdownOpen && (
                        <div className="project-dropdown">
                          {projects.map((project) => (
                            <div 
                              key={project.id} 
                              className="action-menu-item"
                              onClick={() => handleProjectSelect(project.id)}
                              style={{ 
                                paddingLeft: 'var(--space-8)',
                                background: selectedProjectId === project.id ? 'var(--color-input-bg)' : 'transparent'
                              }}
                            >
                              <span>{project.name}</span>
                            </div>
                          ))}
                        </div>
                      )}
                      <div className="action-menu-divider" />
                      <div 
                        className="action-menu-item action-menu-item-highlight" 
                        onClick={handleCreateAgent}
                      >
                        <div className="action-menu-agent-icon">
                          <div className="agent-icon-eye agent-icon-eye-left" />
                          <div className="agent-icon-eye agent-icon-eye-right" />
                        </div>
                        <span style={{ color: 'var(--color-accent)' }}>Create an Agent</span>
                      </div>
                      <div className="action-menu-item action-menu-item-disabled">
                        <img src={`${BASE}/icons/route.svg`} alt="Connectors" style={{ width: 20, height: 20, opacity: 0.5 }} />
                        <span style={{ opacity: 0.5 }}>Add Connectors</span>
                      </div>
                    </div>
                  )}
                  <button className="chat-action-btn" title="Voice input">
                    <img src={`${BASE}/icons/microphone-01.svg`} alt="Microphone" />
                  </button>
                  <button 
                    className="chat-action-btn chat-action-btn-submit" 
                    title="Send"
                    onClick={handleChatSubmit}
                    disabled={isSubmitting || !chatInput.trim()}
                  >
                    <img src={`${BASE}/icons/arrow-3.svg`} alt="Send" style={{ transform: 'rotate(-90deg)' }} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="footer-copyright">
          © 2026 Accenture. All rights reserved.
        </div>

        {isLoading && (
          <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}>
            Loading...
          </div>
        )}
      </div>

      <style>{`
        .action-menu {
          position: absolute;
          bottom: calc(100% + var(--space-2));
          right: 0;
          width: 240px;
          background: var(--color-secondary);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          box-shadow: 0px 4px 22px 0px rgba(116, 119, 122, 0.20);
          z-index: 100;
          padding: var(--space-3) 0;
          display: flex;
          flex-direction: column;
        }
        .action-menu-item {
          display: flex;
          align-items: center;
          gap: var(--space-2);
          padding: 6px var(--space-2);
          margin: 0 var(--space-3);
          cursor: pointer;
          border-radius: 6px;
          font-size: var(--font-size-md);
          font-weight: var(--font-weight-regular);
          color: var(--color-primary);
          line-height: 100%;
          letter-spacing: -0.14px;
          transition: background 0.15s;
        }
        .action-menu-item:hover {
          background: var(--color-input-bg);
        }
        .action-menu-item-highlight {
          background: var(--color-input-bg);
        }
        .action-menu-item-disabled {
          cursor: not-allowed;
        }
        .action-menu-item-disabled:hover {
          background: transparent;
        }
        .action-menu-divider {
          height: 1px;
          background: var(--color-border);
          margin: 6px var(--space-3);
        }
        .action-menu-agent-icon {
          width: 20px;
          height: 20px;
          position: relative;
          border: 1px solid var(--color-accent);
          border-radius: 5px 5px 5px 5px;
        }
        .action-menu-agent-icon::before {
          content: '';
          position: absolute;
          bottom: -1px;
          left: 50%;
          transform: translateX(-50%);
          width: 16px;
          height: 7px;
          border: 1px solid var(--color-accent);
          border-radius: 5px;
          border-top: none;
        }
        .agent-icon-eye {
          position: absolute;
          width: 2px;
          height: 2px;
          background: var(--color-accent);
          border-radius: 1px;
          top: 4px;
        }
        .agent-icon-eye-left {
          left: 5px;
        }
        .agent-icon-eye-right {
          right: 5px;
        }
        .project-dropdown {
          display: flex;
          flex-direction: column;
          max-height: 150px;
          overflow-y: auto;
        }
        .chat-action-btn-submit {
          background: linear-gradient(134deg, #46AFB8 0%, #D9A439 100%);
          border: none;
        }
        .chat-action-btn-submit img {
          filter: brightness(0) invert(1);
        }
      `}</style>
    </Layout>
  );
}