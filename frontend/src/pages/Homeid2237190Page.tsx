import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

export default function HomePage() {
  const navigate = useNavigate();
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(true);
  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');

  const projects = [
    { id: '1', name: 'Technology Reinv…', hasSubmenu: true },
    { id: '2', name: 'Technology Reinventi…', hasSubmenu: false },
    { id: '3', name: 'Technology Reinventi…', hasSubmenu: false },
  ];

  const recentChats = [
    { id: '1', name: 'Technology Reinventi…' },
    { id: '2', name: 'Technology Reinventi…' },
    { id: '3', name: 'Technology Reinventi…' },
  ];

  const hasInput = chatInput.trim().length > 0;

  return (
    <div className="home-container">
      <div className="home-bg-effects">
        <div className="bg-ellipse bg-ellipse-1" />
        <div className="bg-ellipse bg-ellipse-2" />
        <div className="bg-ellipse bg-ellipse-3" />
        <div className="bg-ellipse bg-ellipse-4" />
        <div className="bg-ellipse bg-ellipse-5" />
        <div className="bg-ellipse bg-ellipse-small" />
        <div className="bubble-inner-1" />
        <div className="bubble-inner-2" />
        <div className="bubble-inner-3" />
        <div className="bubble-group">
          <div className="small-ellipse small-ellipse-1" />
          <div className="small-ellipse small-ellipse-2" />
          <div className="small-ellipse small-ellipse-3" />
          <div className="small-ellipse small-ellipse-4" />
          <div className="small-ellipse small-ellipse-border-1" />
          <div className="small-ellipse small-ellipse-border-2" />
          <div className="small-ellipse small-ellipse-solid" />
        </div>
        <div className="highlight-ellipse" />
      </div>

      <header className="topbar">
        <div className="topbar-logo">
          <img src={`${BASE}/icons/group-2061-1.svg`} alt="logo" className="logo-icon" style={{ width: 24, height: 24 }} />
          <span className="logo-text">
            <span>RE</span><span>INVENTION.AI</span>
          </span>
        </div>
        <div className="topbar-actions">
          <button className="topbar-btn" aria-label="Search">
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" style={{ width: 20, height: 20 }} />
          </button>
          <button className="topbar-btn" aria-label="Toggle theme">
            <img src={`${BASE}/icons/moon-01.svg`} alt="theme" style={{ width: 20, height: 20 }} />
          </button>
          <button className="topbar-btn" aria-label="Notifications">
            <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" style={{ width: 20, height: 20 }} />
            <span className="notification-dot" />
          </button>
        </div>
      </header>

      <aside className="sidebar">
        <div className="sidebar-new-chat">
          <button className="new-chat-btn" onClick={() => navigate('/chats')}>
            <div className="new-chat-icon" />
            <span className="new-chat-text">New Chat</span>
          </button>
        </div>

        <nav className="sidebar-nav">
          <button className="nav-item" onClick={() => navigate('/dashboard')}>
            <div className="nav-item-icon">
              <img src={`${BASE}/icons/svg.svg`} alt="Dashboard" style={{ width: 22, height: 22 }} />
            </div>
            <span className="nav-item-text">Dashboard</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/worklist')}>
            <div className="nav-item-icon">
              <img src={`${BASE}/icons/svg-18.svg`} alt="Worklist" style={{ width: 22, height: 22 }} />
            </div>
            <span className="nav-item-text">Worklist</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/marketplace')}>
            <div className="nav-item-icon">
              <img src={`${BASE}/icons/svg-19.svg`} alt="Marketplace" style={{ width: 22, height: 22 }} />
            </div>
            <span className="nav-item-text">Marketplace</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/projects')}>
            <div className="nav-item-icon">
              <img src={`${BASE}/icons/svg-20.svg`} alt="Projects" style={{ width: 22, height: 22 }} />
            </div>
            <span className="nav-item-text">Projects</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/favorites')}>
            <div className="nav-item-icon">
              <img src={`${BASE}/icons/bookmark.svg`} alt="Favorites" style={{ width: 22, height: 22 }} />
            </div>
            <span className="nav-item-text">Favorites</span>
          </button>
        </nav>

        <div className="sidebar-sections">
          <div className="sidebar-section-container">
            <div className="sidebar-divider">
              <div className="sidebar-divider-line" />
            </div>
            <div className="sidebar-section">
              <button className="section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
                <span className="section-title">Projects</span>
                <img
                  src={`${BASE}/icons/svg-4.svg`}
                  alt="expand"
                  className="section-chevron"
                  style={{ width: 14, height: 14, transform: projectsExpanded ? 'rotate(180deg)' : 'none' }}
                />
              </button>
              {projectsExpanded && (
                <div className="section-items">
                  <button className="section-item" onClick={() => navigate('/projects')}>
                    <img src={`${BASE}/icons/svg-5.svg`} alt="create" className="section-item-icon" style={{ width: 18, height: 18 }} />
                    <span className="section-item-text">Create Project</span>
                  </button>
                  {projects.map((project) => (
                    <button key={project.id} className="section-item" onClick={() => navigate(`/projects/${project.id}`)}>
                      <img src={`${BASE}/icons/svg-6.svg`} alt="project" className="section-item-icon" style={{ width: 18, height: 18 }} />
                      <span className="section-item-text">{project.name}</span>
                      {project.hasSubmenu && (
                        <img src={`${BASE}/icons/svg-7.svg`} alt="expand" className="section-item-chevron" style={{ width: 14, height: 14 }} />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="sidebar-section-container">
            <div className="sidebar-divider">
              <div className="sidebar-divider-line" />
            </div>
            <div className="sidebar-section">
              <button className="section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
                <span className="section-title">Recent Chats</span>
                <img
                  src={`${BASE}/icons/svg-4.svg`}
                  alt="expand"
                  className="section-chevron"
                  style={{ width: 14, height: 14, transform: chatsExpanded ? 'rotate(180deg)' : 'none' }}
                />
              </button>
              {chatsExpanded && (
                <div className="section-items">
                  <button className="section-item" onClick={() => navigate('/chats')}>
                    <img src={`${BASE}/icons/svg-11.svg`} alt="new chat" className="section-item-icon" style={{ width: 18, height: 18 }} />
                    <span className="section-item-text">Start new chat</span>
                  </button>
                  {recentChats.map((chat) => (
                    <button key={chat.id} className="section-item" onClick={() => navigate(`/chats/${chat.id}`)}>
                      <img src={`${BASE}/icons/svg-12.svg`} alt="chat" className="section-item-icon" style={{ width: 18, height: 18 }} />
                      <span className="section-item-text">{chat.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="sidebar-section-container">
            <div className="sidebar-divider">
              <div className="sidebar-divider-line" />
            </div>
            <div className="sidebar-section">
              <button className="section-header" onClick={() => setArchivesExpanded(!archivesExpanded)}>
                <span className="section-title">Archives</span>
                <img
                  src={`${BASE}/icons/svg-15.svg`}
                  alt="expand"
                  className="section-chevron"
                  style={{ width: 14, height: 14 }}
                />
              </button>
            </div>
          </div>
        </div>

        <div className="sidebar-user">
          <div className="user-profile">
            <div className="user-avatar-container">
              <div className="user-avatar" />
              <div className="user-status" />
            </div>
            <div className="user-info">
              <span className="user-name">Matthew Hogger</span>
              <span className="user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>

      <div className="content-frame">
        <div className="hero-section">
          <div className="hero-heading">
            <span className="hero-title">Reinvent</span>
            <span className="hero-subtitle">What's Next.</span>
          </div>

          <button className="library-link" onClick={() => navigate('/library')}>
            <span className="library-link-text">Library</span>
            <img src={`${BASE}/icons/arrow-3.svg`} alt="arrow" style={{ width: 14, height: 2 }} />
          </button>

          <div className="feature-cards">
            <div className="feature-card">
              <div className="feature-card-border" />
              <div className="feature-card-icon">
                <img src={`${BASE}/icons/dataflow-01.svg`} alt="dataflow" style={{ width: 31, height: 29 }} />
              </div>
              <p className="feature-card-text">
                Identify the <strong>next best move</strong> for your client and account
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-card-border" />
              <div className="feature-card-icon">
                <img src={`${BASE}/icons/stars-01.svg`} alt="stars" style={{ width: 31, height: 31 }} />
              </div>
              <p className="feature-card-text">
                Surface <strong>white-space and growth opportunities</strong>
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-card-border" />
              <div className="feature-card-icon">
                <img src={`${BASE}/icons/dataflow-01.svg`} alt="dataflow" style={{ width: 31, height: 29 }} />
              </div>
              <p className="feature-card-text">
                Identify <strong>next-wave reinvention opportunities</strong> in client processes
              </p>
            </div>
          </div>

          <div className="pagination-dots">
            <div className="pagination-dot active" />
            <div className="pagination-dot" />
            <div className="pagination-dot" />
          </div>
        </div>

        <div className={`chat-box ${hasInput ? 'chat-box-active' : ''}`}>
          <div className="chat-input-top">
            {hasInput ? (
              <span className="chat-input-text">{chatInput}</span>
            ) : (
              <input
                type="text"
                className="chat-input-field"
                placeholder="Ask anything..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
              />
            )}
          </div>
          <div className="chat-input-bottom">
            <div className="chat-input-left">
              <button className="chat-dropdown">
                <span className="chat-dropdown-text">Agent</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="chat-dropdown-icon" style={{ width: 12, height: 12 }} />
              </button>
              <button className="chat-dropdown">
                <span className="chat-dropdown-text">Auto</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="chat-dropdown-icon" style={{ width: 12, height: 12 }} />
              </button>
            </div>
            <div className="chat-input-right">
              <button
                className={`chat-action-btn add-btn ${isAddMenuOpen ? 'add-btn-active' : ''}`}
                onClick={() => setIsAddMenuOpen(!isAddMenuOpen)}
              >
                <img src={`${BASE}/icons/plus.svg`} alt="add" style={{ width: 9, height: 9 }} />
              </button>
              <button className="chat-action-btn">
                <img src={`${BASE}/icons/microphone-01.svg`} alt="microphone" style={{ width: 16, height: 16 }} />
              </button>
              <button className={`chat-action-btn arrow-btn ${hasInput ? 'arrow-btn-active' : ''}`}>
                <img src={`${BASE}/icons/arrow-3.svg`} alt="send" style={{ width: 12, height: 12, transform: 'rotate(-90deg)' }} />
              </button>
            </div>
          </div>

          {isAddMenuOpen && (
            <div className="add-menu">
              <div className="add-menu-content">
                <div className="add-menu-section">
                  <button className="add-menu-item" onClick={() => setIsAddMenuOpen(false)}>
                    <img src={`${BASE}/icons/paperclip.svg`} alt="attach" style={{ width: 20, height: 20 }} />
                    <span className="add-menu-item-text">Add files or photos</span>
                  </button>
                  <button className="add-menu-item add-menu-item-with-arrow" onClick={() => setIsAddMenuOpen(false)}>
                    <img src={`${BASE}/icons/vector.svg`} alt="project" style={{ width: 17, height: 14 }} />
                    <span className="add-menu-item-text">Add to project</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" style={{ width: 5, height: 10, transform: 'rotate(-90deg)' }} />
                  </button>
                </div>
                <div className="add-menu-divider" />
                <div className="add-menu-section">
                  <button className="add-menu-item add-menu-item-highlight" onClick={() => { setIsAddMenuOpen(false); navigate('/agents/create'); }}>
                    <div className="agent-icon">
                      <div className="agent-icon-inner">
                        <div className="agent-eye" />
                        <div className="agent-eye" />
                      </div>
                      <div className="agent-mouth" />
                    </div>
                    <span className="add-menu-item-text-dark">Create an Agent</span>
                  </button>
                  <button className="add-menu-item add-menu-item-disabled" onClick={() => setIsAddMenuOpen(false)}>
                    <img src={`${BASE}/icons/route.svg`} alt="connectors" style={{ width: 17, height: 17 }} />
                    <span className="add-menu-item-text-muted">Add Connectors</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <span className="copyright">© 2026 Accenture. All rights reserved.</span>
      </div>

      {isAddMenuOpen && <div className="add-menu-backdrop" onClick={() => setIsAddMenuOpen(false)} />}
    </div>
  );
}