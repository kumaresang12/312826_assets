import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, get_projects, get_chats, get_user_profile } from '../api-client';
import type { ProjectResponse, ChatResponse, UserProfileResponse } from '../types';
import './HomePage.css';

export default function HomePage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [recentChats, setRecentChats] = useState<ChatResponse[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfileResponse | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [showChatOptions, setShowChatOptions] = useState(false);
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [projectsRes, chatsRes, profileRes] = await Promise.all([
          get_projects({ page_size: 10 }),
          get_chats({ page_size: 10 }),
          get_user_profile()
        ]);
        setProjects(projectsRes.items);
        setRecentChats(chatsRes.items);
        setUserProfile(profileRes);
      } catch (e) {
        setError((e as Error).message);
      }
    };
    loadData();
  }, []);

  const handleToggleChatOptions = () => {
    setShowChatOptions(!showChatOptions);
    if (showProjectDropdown) setShowProjectDropdown(false);
  };

  const handleSelectProject = (projectId: string) => {
    setSelectedProjectId(projectId);
    setShowProjectDropdown(false);
  };

  const handleCreateAgent = () => {
    setShowChatOptions(false);
    navigate('/agents/create');
  };

  const handleAddConnectors = () => {
    setShowChatOptions(false);
  };

  const handleCreateProject = () => {
    navigate('/projects');
  };

  if (error) {
    return (
      <Layout projects={projects} recentChats={recentChats} userProfile={userProfile} onCreateProject={handleCreateProject}>
        <div className="home-page">
          <div className="home-error">
            <p>Error: {error}</p>
            <button onClick={() => window.location.reload()}>Retry</button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout projects={projects} recentChats={recentChats} userProfile={userProfile} onCreateProject={handleCreateProject}>
      <div className="home-page">
        <div className="home-background">
          <div className="bg-ellipse bg-ellipse-1"></div>
          <div className="bg-ellipse bg-ellipse-2"></div>
          <div className="bg-ellipse bg-ellipse-3"></div>
          <div className="bg-ellipse bg-ellipse-4"></div>
          <div className="bg-ellipse bg-ellipse-5"></div>
          <div className="bg-gradient-shape bg-shape-1"></div>
          <div className="bg-gradient-shape bg-shape-2"></div>
          <div className="bg-gradient-shape bg-shape-3"></div>
          <div className="bg-bubble-group">
            <div className="bg-bubble bg-bubble-1"></div>
            <div className="bg-bubble bg-bubble-2"></div>
            <div className="bg-bubble bg-bubble-3"></div>
            <div className="bg-bubble-ring bg-bubble-ring-1"></div>
            <div className="bg-bubble-ring bg-bubble-ring-2"></div>
          </div>
        </div>
        <div className="home-content">
          <div className="hero-section">
            <div className="hero-title-row">
              <h1 className="hero-title gradient-text">Reinvent</h1>
              <span className="hero-subtitle">What's Next.</span>
            </div>
            <div className="library-link" onClick={() => navigate('/marketplace')}>
              <span>Library</span>
              <img src={`${BASE}/icons/arrow-3.svg`} alt="Arrow" className="library-arrow" />
            </div>
          </div>
          <div className="features-section">
            <div className="features-grid">
              <div className="feature-card">
                <div className="feature-card-border"></div>
                <div className="feature-card-content">
                  <div className="feature-icon-wrapper">
                    <img src={`${BASE}/icons/dataflow-01.svg`} alt="" className="feature-icon" />
                  </div>
                  <p className="feature-text">
                    <span className="feature-title">Identify the </span>
                    <span className="feature-bold">next best move</span>
                    <span className="feature-subtitle"> for your client and account</span>
                  </p>
                </div>
              </div>
              <div className="feature-card">
                <div className="feature-card-border"></div>
                <div className="feature-card-content">
                  <div className="feature-icon-wrapper">
                    <img src={`${BASE}/icons/stars-01.svg`} alt="" className="feature-icon" />
                  </div>
                  <p className="feature-text">
                    <span className="feature-title">Surface </span>
                    <span className="feature-bold">white-space and growth opportunities</span>
                  </p>
                </div>
              </div>
              <div className="feature-card">
                <div className="feature-card-border"></div>
                <div className="feature-card-content">
                  <div className="feature-icon-wrapper">
                    <img src={`${BASE}/icons/dataflow-01.svg`} alt="" className="feature-icon" />
                  </div>
                  <p className="feature-text">
                    <span className="feature-title">Identify </span>
                    <span className="feature-bold">next-wave reinvention opportunities</span>
                    <span className="feature-subtitle"> in client processes</span>
                  </p>
                </div>
              </div>
            </div>
            <div className="carousel-dots">
              <button className="carousel-dot active" aria-label="Slide 1"></button>
              <button className="carousel-dot" aria-label="Slide 2"></button>
              <button className="carousel-dot" aria-label="Slide 3"></button>
            </div>
          </div>
          <div className="chat-input-section">
            <div className="chat-box">
              <div className="chat-box-top">
                <input
                  type="text"
                  className="chat-input"
                  placeholder="I am looking for help with reinvention journey..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                />
              </div>
              <div className="chat-box-bottom">
                <div className="chat-box-left">
                  <div className="chat-dropdown">
                    <span>Agent</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="" className="dropdown-chevron" />
                  </div>
                  <div className="chat-dropdown">
                    <span>Auto</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="" className="dropdown-chevron" />
                  </div>
                </div>
                <div className="chat-box-right">
                  <div className="chat-options-container">
                    <button className="chat-action-btn add-btn" onClick={handleToggleChatOptions}>
                      <img src={`${BASE}/icons/plus.svg`} alt="Add" className="action-icon" />
                    </button>
                    {showChatOptions && (
                      <div className="chat-options-panel">
                        <div className="chat-options-list">
                          <button className="chat-option-item" onClick={() => setShowChatOptions(false)}>
                            <img src={`${BASE}/icons/paperclip.svg`} alt="" className="chat-option-icon" />
                            <span>Add files or photos</span>
                          </button>
                          <div className="chat-option-item-with-submenu">
                            <button
                              className="chat-option-item"
                              onClick={() => setShowProjectDropdown(!showProjectDropdown)}
                            >
                              <img src={`${BASE}/icons/container-6.svg`} alt="" className="chat-option-icon" />
                              <span>Add to project</span>
                              <img
                                src={`${BASE}/icons/chevron-down.svg`}
                                alt=""
                                className={`chat-option-chevron ${showProjectDropdown ? 'rotated' : ''}`}
                              />
                            </button>
                            {showProjectDropdown && (
                              <div className="project-dropdown">
                                {projects.length > 0 ? (
                                  projects.slice(0, 5).map((project) => (
                                    <button
                                      key={project.id}
                                      className={`project-dropdown-item ${selectedProjectId === project.id ? 'selected' : ''}`}
                                      onClick={() => handleSelectProject(project.id)}
                                    >
                                      {project.name}
                                    </button>
                                  ))
                                ) : (
                                  <div className="project-dropdown-empty">No projects</div>
                                )}
                              </div>
                            )}
                          </div>
                          <div className="chat-options-divider"></div>
                          <button className="chat-option-item chat-option-highlighted" onClick={handleCreateAgent}>
                            <div className="create-agent-icon">
                              <div className="agent-icon-head"></div>
                              <div className="agent-icon-body"></div>
                              <div className="agent-icon-eye agent-icon-eye-left"></div>
                              <div className="agent-icon-eye agent-icon-eye-right"></div>
                            </div>
                            <span>Create an Agent</span>
                          </button>
                          <button className="chat-option-item chat-option-disabled" onClick={handleAddConnectors}>
                            <img src={`${BASE}/icons/route.svg`} alt="" className="chat-option-icon" />
                            <span>Add Connectors</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                  <button className="chat-action-btn">
                    <img src={`${BASE}/icons/microphone-01.svg`} alt="Microphone" className="action-icon" />
                  </button>
                  <button className="chat-action-btn send-btn">
                    <img src={`${BASE}/icons/arrow-3.svg`} alt="Send" className="action-icon send-icon" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="footer-copyright">© 2026 Accenture. All rights reserved.</div>
      </div>
      {showChatOptions && <div className="chat-options-backdrop" onClick={() => setShowChatOptions(false)}></div>}
    </Layout>
  );
}