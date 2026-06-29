import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE, get_dashboard_stats, list_projects, list_chats, create_chat } from '../api-client';
import type { DashboardStatsResponse, ProjectResponse, ChatResponse } from '../types';

const Homeid2237190Page: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [recentChats, setRecentChats] = useState<ChatResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [chatInput, setChatInput] = useState('I am looking for help with reinvention journey to create a strategic roadmap with a journey plan');
  const [creatingChat, setCreatingChat] = useState(false);
  const [showAddMenu, setShowAddMenu] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [statsData, projectsData, chatsData] = await Promise.all([
          get_dashboard_stats(),
          list_projects({ page_size: 3 }),
          list_chats({ page_size: 3 })
        ]);
        setStats(statsData);
        setProjects(projectsData.items);
        setRecentChats(chatsData.items);
      } catch (e) {
        console.error(e);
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
      console.error(e);
    } finally {
      setCreatingChat(false);
    }
  };

  const handleChatSubmit = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleNewChat();
    }
  };

  const isActive = (path: string) => location.pathname === path;

  const handleAddClick = () => {
    setShowAddMenu(!showAddMenu);
  };

  const handleCreateAgent = () => {
    setShowAddMenu(false);
    navigate('/agents/create');
  };

  const handleAddFiles = () => {
    setShowAddMenu(false);
  };

  const handleAddToProject = () => {
    setShowAddMenu(false);
  };

  const handleAddConnectors = () => {
    setShowAddMenu(false);
    navigate('/connectors');
  };

  return (
    <>
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/group-2061.svg`} alt="logo" className="logo-icon" />
          <span className="logo-text"><span>RE</span>INVENTION.AI</span>
        </div>
        <div className="header-actions">
          <button className="header-button" onClick={() => navigate('/search')}>
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" />
          </button>
          <button className="header-button" onClick={() => {}}>
            <img src={`${BASE}/icons/moon-01.svg`} alt="theme" />
          </button>
          <button className="header-button" onClick={() => navigate('/notifications')}>
            <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" />
            {stats && stats.pending_worklist_items > 0 && <span className="notification-badge" />}
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-container">
          <button className="new-chat-button" onClick={handleNewChat} disabled={creatingChat}>
            <div className="new-chat-icon">
              <img src={`${BASE}/icons/stars-01.svg`} alt="new chat" style={{ width: 20, height: 20 }} />
            </div>
            <span className="new-chat-text">New Chat</span>
          </button>
        </div>
        <nav className="sidebar-nav">
          <button className={`nav-button ${isActive('/dashboard') ? 'active' : ''}`} onClick={() => navigate('/dashboard')}>
            <div className="nav-icon-container">
              <img src={`${BASE}/icons/svg.svg`} alt="dashboard" className="nav-icon" />
            </div>
            <span className="nav-text">Dashboard</span>
          </button>
          <button className={`nav-button ${isActive('/worklist') ? 'active' : ''}`} onClick={() => navigate('/worklist')}>
            <div className="nav-icon-container">
              <img src={`${BASE}/icons/svg-1.svg`} alt="worklist" className="nav-icon" />
            </div>
            <span className="nav-text">Worklist</span>
          </button>
          <button className={`nav-button ${isActive('/marketplace') ? 'active' : ''}`} onClick={() => navigate('/marketplace')}>
            <div className="nav-icon-container">
              <img src={`${BASE}/icons/svg-2.svg`} alt="marketplace" className="nav-icon" />
            </div>
            <span className="nav-text">Marketplace</span>
          </button>
          <button className={`nav-button ${isActive('/projects') ? 'active' : ''}`} onClick={() => navigate('/projects')}>
            <div className="nav-icon-container">
              <img src={`${BASE}/icons/svg-3.svg`} alt="projects" className="nav-icon" />
            </div>
            <span className="nav-text">Projects</span>
          </button>
          <button className={`nav-button ${isActive('/favorites') ? 'active' : ''}`} onClick={() => navigate('/favorites')}>
            <div className="nav-icon-container">
              <img src={`${BASE}/icons/bookmark.svg`} alt="favorites" className="nav-icon" />
            </div>
            <span className="nav-text">Favorites</span>
          </button>
        </nav>
        <div className="sidebar-margin">
          <div className="sidebar-margin-inner">
            <div className="sidebar-divider"><div className="divider-line" /></div>
            <div className="sidebar-section">
              <button className="section-header">
                <span className="section-title">Projects</span>
                <img src={`${BASE}/icons/svg-4.svg`} alt="expand" className="section-chevron" />
              </button>
              <div className="section-items">
                <button className="section-item" onClick={() => navigate('/projects/create')}>
                  <img src={`${BASE}/icons/svg-5.svg`} alt="create" className="section-item-icon" />
                  <span className="section-item-text">Create Project</span>
                </button>
                {projects.map((p) => (
                  <button key={p.id} className="section-item" onClick={() => navigate(`/projects/${p.id}`)}>
                    <img src={`${BASE}/icons/svg-6.svg`} alt="project" className="section-item-icon" />
                    <span className="section-item-text">{p.name.length > 20 ? p.name.slice(0, 17) + '…' : p.name}</span>
                    <img src={`${BASE}/icons/svg-7.svg`} alt="expand" className="section-item-expand" />
                  </button>
                ))}
              </div>
            </div>
            <div className="sidebar-divider"><div className="divider-line" /></div>
            <div className="sidebar-section">
              <button className="section-header">
                <span className="section-title">Recent Chats</span>
                <img src={`${BASE}/icons/svg-4.svg`} alt="expand" className="section-chevron" />
              </button>
              <div className="section-items">
                <button className="section-item" onClick={handleNewChat}>
                  <img src={`${BASE}/icons/svg-11.svg`} alt="new" className="section-item-icon" />
                  <span className="section-item-text">Start new chat</span>
                </button>
                {recentChats.map((c) => (
                  <button key={c.id} className="section-item" onClick={() => navigate(`/chats/${c.id}`)}>
                    <img src={`${BASE}/icons/svg-12.svg`} alt="chat" className="section-item-icon" />
                    <span className="section-item-text">{c.title && c.title.length > 20 ? c.title.slice(0, 17) + '…' : c.title || 'Untitled Chat'}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="sidebar-divider"><div className="divider-line" /></div>
            <div className="sidebar-section">
              <button className="section-header" onClick={() => navigate('/archives')}>
                <span className="section-title">Archives</span>
                <img src={`${BASE}/icons/svg-15.svg`} alt="expand" className="section-chevron" />
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-footer">
          <button className="user-profile" onClick={() => navigate('/settings')}>
            <div className="user-avatar-container">
              <div className="user-avatar">
                <div style={{ width: 42, height: 42, background: 'var(--color-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 500, color: 'var(--color-surface)' }}>MH</div>
              </div>
              <div className="user-status" />
            </div>
            <div className="user-info">
              <span className="user-name">Matthew Hogger</span>
              <span className="user-role">Solution Architect</span>
            </div>
          </button>
        </div>
      </aside>
      <main className="main-content">
        <div className="page-content">
          <div className="home-page">
            <div className="background-effects">
              <div className="bg-ellipse bg-ellipse-1" />
              <div className="bg-ellipse bg-ellipse-2" />
              <div className="bg-ellipse bg-ellipse-3" />
              <div className="bg-ellipse bg-ellipse-4" />
              <div className="bg-ellipse bg-ellipse-5" />
              <div className="bg-ellipse bg-ellipse-6" />
            </div>
            <div className="home-content">
              <div className="hero-section">
                <div className="hero-title-container">
                  <span className="hero-title">Reinvent</span>
                  <span className="hero-subtitle">What's Next.</span>
                </div>
                <a className="library-link" onClick={() => navigate('/library')}>
                  <span className="library-text">Library</span>
                  <img src={`${BASE}/icons/arrow-3.svg`} alt="arrow" className="library-arrow" />
                </a>
                <div className="feature-cards">
                  <div className="feature-card">
                    <img src={`${BASE}/icons/dataflow-01.svg`} alt="identify" className="feature-icon" />
                    <p className="feature-text">Identify the <strong>next best move</strong> for your client and account</p>
                  </div>
                  <div className="feature-card">
                    <img src={`${BASE}/icons/stars-01.svg`} alt="surface" className="feature-icon" style={{ width: 31, height: 31 }} />
                    <p className="feature-text">Surface <strong>white-space and growth opportunities</strong></p>
                  </div>
                  <div className="feature-card">
                    <img src={`${BASE}/icons/dataflow-01.svg`} alt="reinvention" className="feature-icon" />
                    <p className="feature-text">Identify <strong>next-wave reinvention opportunities</strong> in client processes</p>
                  </div>
                </div>
                <div className="pagination-dots">
                  <div className="dot active" />
                  <div className="dot" />
                  <div className="dot" />
                </div>
                <div className="chat-box-container">
                  <div className="chat-box chat-box-gradient">
                    <div className="chat-input-top">
                      <textarea
                        className="chat-textarea"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyDown={handleChatSubmit}
                        rows={2}
                      />
                    </div>
                    <div className="chat-input-bottom">
                      <div className="chat-dropdowns">
                        <button className="chat-dropdown">
                          <span className="chat-dropdown-text">Agent</span>
                          <img src={`${BASE}/icons/chevron-down.svg`} alt="dropdown" className="chat-dropdown-icon" />
                        </button>
                        <button className="chat-dropdown">
                          <span className="chat-dropdown-text">Auto</span>
                          <img src={`${BASE}/icons/chevron-down.svg`} alt="dropdown" className="chat-dropdown-icon" />
                        </button>
                      </div>
                      <div className="chat-actions">
                        <button className="chat-action-btn chat-action-btn-accent" onClick={handleAddClick}>
                          <img src={`${BASE}/icons/plus.svg`} alt="add" style={{ width: 16, height: 16 }} />
                        </button>
                        <button className="chat-action-btn">
                          <img src={`${BASE}/icons/microphone-01.svg`} alt="mic" style={{ width: 16, height: 16 }} />
                        </button>
                        <button className="chat-action-btn chat-action-btn-send" onClick={handleNewChat} disabled={creatingChat}>
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M6 10V2M6 2L2 6M6 2L10 6" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                  {showAddMenu && (
                    <div className="add-menu">
                      <div className="add-menu-inner">
                        <div className="add-menu-section">
                          <button className="add-menu-item" onClick={handleAddFiles}>
                            <img src={`${BASE}/icons/paperclip.svg`} alt="files" style={{ width: 20, height: 20 }} />
                            <span className="add-menu-item-text">Add files or photos</span>
                          </button>
                          <button className="add-menu-item" onClick={handleAddToProject}>
                            <img src={`${BASE}/icons/vector.svg`} alt="project" style={{ width: 17, height: 14 }} />
                            <span className="add-menu-item-text">Add to project</span>
                            <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" className="add-menu-chevron" style={{ transform: 'rotate(-90deg)' }} />
                          </button>
                        </div>
                        <div className="add-menu-divider" />
                        <div className="add-menu-section">
                          <button className="add-menu-item add-menu-item-highlight" onClick={handleCreateAgent}>
                            <div className="add-menu-agent-icon">
                              <div className="agent-icon-face">
                                <div className="agent-icon-eye" />
                                <div className="agent-icon-eye" />
                              </div>
                              <div className="agent-icon-body" />
                            </div>
                            <span className="add-menu-item-text add-menu-item-text-dark">Create an Agent</span>
                          </button>
                          <button className="add-menu-item" onClick={handleAddConnectors}>
                            <img src={`${BASE}/icons/route.svg`} alt="connectors" style={{ width: 20, height: 20 }} />
                            <span className="add-menu-item-text add-menu-item-text-muted">Add Connectors</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <span className="copyright">© 2026 Accenture. All rights reserved.</span>
          </div>
        </div>
      </main>
    </>
  );
};

export default Homeid2237190Page;