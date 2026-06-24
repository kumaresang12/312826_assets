import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_marketplace_home, list_projects, get_recent_chats, create_chat, create_project } from '../api-client';
import type { MarketplaceHomeResponse, ProjectResponse, RecentChatItem } from '../types';

const Homeid2237190Page: React.FC = () => {
  const navigate = useNavigate();
  const chatInputRef = useRef<HTMLInputElement>(null);
  const [homeData, setHomeData] = useState<MarketplaceHomeResponse | null>(null);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [recentChats, setRecentChats] = useState<RecentChatItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [chatMessage, setChatMessage] = useState('I am looking for help with reinvention journey to create a strategic roadmap with a journey plan');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    projects: true,
    recentChats: true,
    archives: false,
  });
  const [darkMode, setDarkMode] = useState(false);
  const [showAddMenu, setShowAddMenu] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [home, proj, chats] = await Promise.all([
          get_marketplace_home(),
          list_projects({ page_size: 10 }),
          get_recent_chats(5),
        ]);
        setHomeData(home);
        setProjects(proj.items);
        setRecentChats(chats.items);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.add-menu-wrapper')) {
        setShowAddMenu(false);
      }
    };
    if (showAddMenu) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [showAddMenu]);

  const handleNewChat = () => {
    setChatMessage('');
    chatInputRef.current?.focus();
  };

  const handleChatSubmit = async () => {
    if (!chatMessage.trim() || submitting) return;
    setSubmitting(true);
    try {
      const chat = await create_chat({ initial_message: chatMessage.trim() });
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleChatSubmit();
    }
  };

  const toggleSection = (section: string) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const toggleDarkMode = () => {
    setDarkMode((prev) => !prev);
  };

  const handleCreateProject = async () => {
    const name = window.prompt('Enter project name:');
    if (!name) return;
    try {
      const proj = await create_project({ name });
      setProjects((prev) => [proj, ...prev]);
      setToast('Project created');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStartNewChat = async () => {
    try {
      const chat = await create_chat({ initial_message: 'New conversation' });
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleAddFiles = () => {
    setShowAddMenu(false);
    setToast('File upload dialog opened');
  };

  const handleAddToProject = () => {
    setShowAddMenu(false);
    setToast('Add to project menu opened');
  };

  const handleCreateAgent = () => {
    setShowAddMenu(false);
    navigate('/marketplace');
    setToast('Create an Agent');
  };

  const handleAddConnectors = () => {
    setShowAddMenu(false);
    setToast('Connectors feature coming soon');
  };

  if (loading) {
    return (
      <div className="app-layout">
        <div className="loading-spinner">Loading...</div>
      </div>
    );
  }

  return (
    <>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <button className="new-chat-btn" onClick={handleNewChat}>
              <div className="new-chat-icon-wrapper">
                <div className="new-chat-icon" />
              </div>
              <span className="new-chat-text">New Chat</span>
            </button>
          </div>
          <nav className="sidebar-nav" style={{ marginTop: '0' }}>
            <button className="nav-item" onClick={() => navigate('/dashboard')}>
              <div className="nav-icon-wrapper">
                <img src={`${BASE}/icons/svg.svg`} alt="Dashboard" className="nav-icon" />
              </div>
              <span className="nav-text">Dashboard</span>
            </button>
            <button className="nav-item" onClick={() => navigate('/worklist')}>
              <div className="nav-icon-wrapper">
                <img src={`${BASE}/icons/svg-18.svg`} alt="Worklist" className="nav-icon" />
              </div>
              <span className="nav-text">Worklist</span>
            </button>
            <button className="nav-item" onClick={() => navigate('/marketplace')}>
              <div className="nav-icon-wrapper">
                <img src={`${BASE}/icons/svg-19.svg`} alt="Marketplace" className="nav-icon" />
              </div>
              <span className="nav-text">Marketplace</span>
            </button>
            <button className="nav-item" onClick={() => navigate('/projects')}>
              <div className="nav-icon-wrapper">
                <img src={`${BASE}/icons/svg-20.svg`} alt="Projects" className="nav-icon" />
              </div>
              <span className="nav-text">Projects</span>
            </button>
            <button className="nav-item" onClick={() => navigate('/favorites')}>
              <div className="nav-icon-wrapper">
                <img src={`${BASE}/icons/bookmark.svg`} alt="Favorites" className="nav-icon" />
              </div>
              <span className="nav-text">Favorites</span>
            </button>
          </nav>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-middle-inner">
            <div className="sidebar-divider">
              <div className="divider-line" />
            </div>
            <div className="sidebar-section">
              <button className="section-header" onClick={() => toggleSection('projects')}>
                <span className="section-title">Projects</span>
                <img
                  src={`${BASE}/icons/svg-4.svg`}
                  alt="Toggle"
                  className={`section-chevron ${!openSections.projects ? 'collapsed' : ''}`}
                />
              </button>
              {openSections.projects && (
                <div className="section-list">
                  <button className="section-item" onClick={handleCreateProject}>
                    <img src={`${BASE}/icons/svg-5.svg`} alt="Create" className="section-item-icon" />
                    <span className="section-item-text">Create Project</span>
                  </button>
                  {projects.slice(0, 3).map((proj) => (
                    <button
                      key={proj.id}
                      className="section-item"
                      onClick={() => navigate(`/projects/${proj.id}`)}
                    >
                      <img src={`${BASE}/icons/svg-6.svg`} alt="Project" className="section-item-icon" />
                      <span className="section-item-text">{proj.name.length > 18 ? proj.name.slice(0, 18) + '…' : proj.name}</span>
                      <img src={`${BASE}/icons/svg-7.svg`} alt="Expand" className="section-item-chevron" />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="sidebar-divider">
              <div className="divider-line" />
            </div>
            <div className="sidebar-section">
              <button className="section-header" onClick={() => toggleSection('recentChats')}>
                <span className="section-title">Recent Chats</span>
                <img
                  src={`${BASE}/icons/svg-4.svg`}
                  alt="Toggle"
                  className={`section-chevron ${!openSections.recentChats ? 'collapsed' : ''}`}
                />
              </button>
              {openSections.recentChats && (
                <div className="section-list">
                  <button className="section-item" onClick={handleStartNewChat}>
                    <img src={`${BASE}/icons/svg-11.svg`} alt="New Chat" className="section-item-icon" />
                    <span className="section-item-text">Start new chat</span>
                  </button>
                  {recentChats.slice(0, 3).map((chat) => (
                    <button
                      key={chat.id}
                      className="section-item"
                      onClick={() => navigate(`/chats/${chat.id}`)}
                    >
                      <img src={`${BASE}/icons/svg-12.svg`} alt="Chat" className="section-item-icon" />
                      <span className="section-item-text">{chat.title.length > 20 ? chat.title.slice(0, 20) + '…' : chat.title}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="sidebar-divider">
              <div className="divider-line" />
            </div>
            <div className="sidebar-section">
              <button className="section-header" onClick={() => toggleSection('archives')}>
                <span className="section-title">Archives</span>
                <img
                  src={`${BASE}/icons/svg-15.svg`}
                  alt="Toggle"
                  className={`section-chevron ${!openSections.archives ? 'collapsed' : ''}`}
                />
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar-wrapper">
              <div className="user-avatar" style={{ background: 'var(--color-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', fontWeight: 500, color: 'var(--color-gray-text)' }}>MH</div>
              <div className="user-status" />
            </div>
            <div className="user-info">
              <span className="user-name">Matthew Hogger</span>
              <span className="user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <div className="logo-wrapper">
            <img src={`${BASE}/icons/group-2061-1.svg`} alt="Logo" className="logo-icon" />
            <span className="logo-text">
              <span>RE</span>
              <span>INVENTION.AI</span>
            </span>
          </div>
          <div className="topbar-actions">
            <button className="topbar-btn" onClick={() => navigate('/marketplace')} title="Search">
              <img src={`${BASE}/icons/search-lg.svg`} alt="Search" className="topbar-icon" />
            </button>
            <button className="topbar-btn" onClick={toggleDarkMode} title="Toggle theme">
              <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" className="topbar-icon" />
            </button>
            <button className="topbar-btn" onClick={() => setToast('Notifications opened')} title="Notifications">
              <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" className="topbar-icon" />
              <img src={`${BASE}/icons/ellipse-1154.svg`} alt="" className="notification-dot-icon" />
            </button>
          </div>
        </header>
        <div className="home-page">
          <div className="home-background">
            <div className="bg-ellipse bg-ellipse-1" />
            <div className="bg-ellipse bg-ellipse-2" />
            <div className="bg-ellipse bg-ellipse-3" />
            <div className="bg-ellipse bg-ellipse-4" />
            <div className="bg-ellipse bg-ellipse-5" />
            <div className="bg-ellipse bg-ellipse-6" />
            <div className="bg-vector bg-vector-1" />
            <div className="bg-vector bg-vector-2" />
            <div className="hero-bubble-group">
              <div className="hero-bubble-outer" />
              <div className="hero-bubble-glow" />
              <div className="hero-bubble-white" />
              <div className="hero-bubble-inner" />
              <img src={`${BASE}/icons/ellipse-1162.svg`} alt="" className="hero-bubble-dot" style={{ position: 'absolute', width: '19px', height: '19px', top: '110px', left: '675px', opacity: 0.3 }} />
            </div>
            <div className="hero-decorative-circles">
              <img src={`${BASE}/icons/ellipse-1164-1.svg`} alt="" style={{ position: 'absolute', width: '51px', height: '52px', top: '14px', left: '71px', opacity: 0.3, filter: 'blur(37px)' }} />
              <img src={`${BASE}/icons/ellipse-1165-1.svg`} alt="" style={{ position: 'absolute', width: '21px', height: '22px', top: '10px', left: '118px', opacity: 0.3, filter: 'blur(37px)' }} />
              <img src={`${BASE}/icons/ellipse-1161-1.svg`} alt="" style={{ position: 'absolute', width: '26px', height: '26px', top: '24px', left: '88px', filter: 'blur(3px)' }} />
              <img src={`${BASE}/icons/ellipse-1163-1.svg`} alt="" style={{ position: 'absolute', width: '8px', height: '8px', top: '14px', left: '124px', filter: 'blur(3px)' }} />
            </div>
          </div>
          <div className="home-content">
            <div className="hero-section" style={{ position: 'relative' }}>
              <a className="library-link" onClick={() => navigate('/marketplace')}>
                <span className="library-text">Library</span>
                <img src={`${BASE}/icons/arrow-3.svg`} alt="Arrow" className="library-arrow" />
              </a>
              <div className="hero-header">
                <span className="hero-title">Reinvent</span>
                <span className="hero-subtitle">What's Next.</span>
              </div>
              <div className="value-cards">
                {homeData?.value_propositions?.slice(0, 3).map((vp, idx) => (
                  <div key={vp.id} className="value-card">
                    <img
                      src={`${BASE}/icons/${idx === 1 ? 'stars-01' : 'dataflow-01'}.svg`}
                      alt={vp.title}
                      className="value-card-icon"
                    />
                    <div className="value-card-text" dangerouslySetInnerHTML={{
                      __html: idx === 0
                        ? 'Identify the <strong>next best move</strong> for your client and account'
                        : idx === 1
                        ? 'Surface <strong>white-space and growth opportunities</strong>'
                        : 'Identify <strong>next-wave reinvention opportunities</strong> in client processes'
                    }} />
                  </div>
                )) || (
                  <>
                    <div className="value-card">
                      <img src={`${BASE}/icons/dataflow-01.svg`} alt="Identify" className="value-card-icon" />
                      <div className="value-card-text">
                        Identify the <strong>next best move</strong> for your client and account
                      </div>
                    </div>
                    <div className="value-card">
                      <img src={`${BASE}/icons/stars-01.svg`} alt="Surface" className="value-card-icon" />
                      <div className="value-card-text">
                        Surface <strong>white-space and growth opportunities</strong>
                      </div>
                    </div>
                    <div className="value-card">
                      <img src={`${BASE}/icons/dataflow-01.svg`} alt="Reinvention" className="value-card-icon" />
                      <div className="value-card-text">
                        Identify <strong>next-wave reinvention opportunities</strong> in client processes
                      </div>
                    </div>
                  </>
                )}
              </div>
              <div className="carousel-dots">
                <div className="dot active" />
                <div className="dot" />
                <div className="dot" />
              </div>
              <div className="chat-box-wrapper">
                <div className="chat-box chat-box-gradient">
                  <div className="chat-top">
                    <span className="chat-input-text">{chatMessage}</span>
                  </div>
                  <div className="chat-bottom">
                    <div className="chat-left">
                      <button className="chat-dropdown">
                        <span className="chat-dropdown-text">Agent</span>
                        <svg className="chat-dropdown-icon" viewBox="0 0 12 12" fill="none">
                          <path d="M3 4.5L6 7.5L9 4.5" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </button>
                      <button className="chat-dropdown">
                        <span className="chat-dropdown-text">Auto</span>
                        <svg className="chat-dropdown-icon" viewBox="0 0 12 12" fill="none">
                          <path d="M3 4.5L6 7.5L9 4.5" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </button>
                    </div>
                    <div className="chat-right">
                      <div className="add-menu-wrapper">
                        <button 
                          className="chat-action-btn chat-action-btn-add" 
                          title="Add" 
                          onClick={(e) => { e.stopPropagation(); setShowAddMenu(!showAddMenu); }}
                        >
                          <svg className="chat-action-icon" viewBox="0 0 16 16" fill="none">
                            <path d="M8 3.33334V12.6667" stroke="#1D163D" strokeLinecap="round" strokeLinejoin="round"/>
                            <path d="M3.33334 8H12.6667" stroke="#1D163D" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </button>
                        {showAddMenu && (
                          <div className="add-menu">
                            <div className="add-menu-inner">
                              <div className="add-menu-section">
                                <button className="add-menu-item" onClick={handleAddFiles}>
                                  <img src={`${BASE}/icons/paperclip.svg`} alt="Paperclip" className="add-menu-icon" />
                                  <span className="add-menu-text">Add files or photos</span>
                                </button>
                                <button className="add-menu-item add-menu-item-with-arrow" onClick={handleAddToProject}>
                                  <img src={`${BASE}/icons/vector.svg`} alt="Folder" className="add-menu-icon" />
                                  <span className="add-menu-text">Add to project</span>
                                  <svg className="add-menu-arrow" viewBox="0 0 20 20" fill="none">
                                    <path d="M7.5 5L12.5 10L7.5 15" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
                                  </svg>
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
                                  <span className="add-menu-text add-menu-text-dark">Create an Agent</span>
                                </button>
                                <button className="add-menu-item add-menu-item-disabled" onClick={handleAddConnectors}>
                                  <img src={`${BASE}/icons/route.svg`} alt="Route" className="add-menu-icon" />
                                  <span className="add-menu-text add-menu-text-muted">Add Connectors</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                      <button className="chat-action-btn" title="Voice input">
                        <svg className="chat-action-icon" viewBox="0 0 16 16" fill="none">
                          <path d="M8 1.33334V10.6667M8 1.33334C6.89543 1.33334 6 2.22877 6 3.33334V8.00001C6 9.10458 6.89543 10 8 10C9.10457 10 10 9.10458 10 8.00001V3.33334C10 2.22877 9.10457 1.33334 8 1.33334Z" stroke="#74777A" strokeLinecap="round" strokeLinejoin="round"/>
                          <path d="M12.6667 6.66666V8C12.6667 10.5773 10.5773 12.6667 8 12.6667C5.42267 12.6667 3.33334 10.5773 3.33334 8V6.66666" stroke="#74777A" strokeLinecap="round" strokeLinejoin="round"/>
                          <path d="M8 12.6667V14.6667" stroke="#74777A" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </button>
                      <button className="chat-action-btn chat-action-btn-send" onClick={handleChatSubmit} disabled={submitting} title="Send">
                        <svg className="chat-action-icon" viewBox="0 0 16 16" fill="none">
                          <path d="M8 14V2M8 2L3 7M8 2L13 7" stroke="#FFFFFF" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <footer className="footer">
            <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
          </footer>
        </div>
      </main>
      {toast && <div className="toast">{toast}</div>}
    </>
  );
};

export default Homeid2237190Page;