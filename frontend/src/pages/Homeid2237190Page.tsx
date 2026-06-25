import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, list_projects, list_chats, list_notifications, mark_notification_read, mark_all_notifications_read, create_chat, create_project } from '../api-client';
import type { ProjectResponse, ChatResponse, NotificationResponse } from '../types';

const Homeid2237190Page: React.FC = () => {
  const navigate = useNavigate();
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    projects: true,
    recentChats: true,
    archives: false,
  });
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [recentChats, setRecentChats] = useState<ChatResponse[]>([]);
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAddMenu, setShowAddMenu] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [projectsRes, chatsRes] = await Promise.all([
          list_projects({ page_size: 3 }),
          list_chats({ is_archived: false, page_size: 3 }),
        ]);
        setProjects(projectsRes.items);
        setRecentChats(chatsRes.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadData();
  }, []);

  const loadNotifications = async () => {
    try {
      const res = await list_notifications({ page_size: 10 });
      setNotifications(res.items);
      setUnreadCount(res.unread_count);
    } catch (e) {
      console.error(e);
    }
  };

  const handleNotificationClick = () => {
    if (!showNotifications) {
      loadNotifications();
    }
    setShowNotifications(!showNotifications);
  };

  const handleMarkRead = async (id: string) => {
    try {
      await mark_notification_read(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (e) {
      console.error(e);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await mark_all_notifications_read();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (e) {
      console.error(e);
    }
  };

  const toggleSection = (section: string) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const handleChatSubmit = async () => {
    if (!chatInput.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const chat = await create_chat({ initial_message: chatInput });
      navigate(`/chat/${chat.id}`);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNewChat = async () => {
    try {
      const chat = await create_chat({});
      navigate(`/chat/${chat.id}`);
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateProject = async () => {
    const name = window.prompt('Enter project name:');
    if (name) {
      try {
        const project = await create_project({ name });
        setProjects((prev) => [project, ...prev].slice(0, 3));
      } catch (e) {
        console.error(e);
      }
    }
  };

  const handleAddMenuToggle = () => {
    setShowAddMenu(!showAddMenu);
  };

  const handleAddFiles = () => {
    setShowAddMenu(false);
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.click();
  };

  const handleCreateAgent = () => {
    setShowAddMenu(false);
    navigate('/marketplace');
  };

  const handleAddConnectors = () => {
    setShowAddMenu(false);
  };

  return (
    <>
      <aside className="sidebar">
        <div className="sidebar-top">
          <button className="new-chat-btn" onClick={handleNewChat}>
            <div className="new-chat-icon">
              <img src={`${BASE}/icons/stars-01.svg`} alt="New Chat" style={{ width: 20, height: 20 }} />
            </div>
            <span className="new-chat-text">New Chat</span>
          </button>
        </div>
        <nav className="sidebar-nav">
          <button className="nav-item" onClick={() => navigate('/dashboard')}>
            <div className="nav-icon">
              <img src={`${BASE}/icons/svg.svg`} alt="Dashboard" style={{ width: 22, height: 22 }} />
            </div>
            <span className="nav-text">Dashboard</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/worklist')}>
            <div className="nav-icon">
              <img src={`${BASE}/icons/svg-18.svg`} alt="Worklist" style={{ width: 22, height: 22 }} />
            </div>
            <span className="nav-text">Worklist</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/marketplace')}>
            <div className="nav-icon">
              <img src={`${BASE}/icons/svg-19.svg`} alt="Marketplace" style={{ width: 22, height: 22 }} />
            </div>
            <span className="nav-text">Marketplace</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/projects')}>
            <div className="nav-icon">
              <img src={`${BASE}/icons/svg-20.svg`} alt="Projects" style={{ width: 22, height: 22 }} />
            </div>
            <span className="nav-text">Projects</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/favorites')}>
            <div className="nav-icon">
              <img src={`${BASE}/icons/bookmark.svg`} alt="Favorites" style={{ width: 22, height: 22 }} />
            </div>
            <span className="nav-text">Favorites</span>
          </button>
        </nav>
        <div className="sidebar-sections">
          <div className="sidebar-sections-inner">
            <div className="divider-container">
              <div className="divider" />
            </div>
            <div className="section-container">
              <button className="section-header" onClick={() => toggleSection('projects')}>
                <span className="section-title">Projects</span>
                <img
                  src={`${BASE}/icons/svg-4.svg`}
                  alt="Toggle"
                  className="section-chevron"
                  style={{ transform: openSections.projects ? 'rotate(0deg)' : 'rotate(-90deg)' }}
                />
              </button>
              {openSections.projects && (
                <div className="section-content">
                  <button className="section-item" onClick={handleCreateProject}>
                    <img src={`${BASE}/icons/svg-5.svg`} alt="Create" className="section-item-icon" />
                    <span className="section-item-text">Create Project</span>
                  </button>
                  {projects.map((project) => (
                    <button key={project.id} className="section-item" onClick={() => navigate(`/projects/${project.id}`)}>
                      <img src={`${BASE}/icons/svg-6.svg`} alt="Project" className="section-item-icon" />
                      <span className="section-item-text">{project.name.length > 18 ? project.name.slice(0, 18) + '…' : project.name}</span>
                      <img src={`${BASE}/icons/svg-7.svg`} alt="Expand" className="section-item-chevron" />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="divider-container">
              <div className="divider" />
            </div>
            <div className="section-container">
              <button className="section-header" onClick={() => toggleSection('recentChats')}>
                <span className="section-title">Recent Chats</span>
                <img
                  src={`${BASE}/icons/svg-4.svg`}
                  alt="Toggle"
                  className="section-chevron"
                  style={{ transform: openSections.recentChats ? 'rotate(0deg)' : 'rotate(-90deg)' }}
                />
              </button>
              {openSections.recentChats && (
                <div className="section-content">
                  <button className="section-item" onClick={handleNewChat}>
                    <img src={`${BASE}/icons/svg-11.svg`} alt="New Chat" className="section-item-icon" />
                    <span className="section-item-text">Start new chat</span>
                  </button>
                  {recentChats.map((chat) => (
                    <button key={chat.id} className="section-item" onClick={() => navigate(`/chat/${chat.id}`)}>
                      <img src={`${BASE}/icons/svg-12.svg`} alt="Chat" className="section-item-icon" />
                      <span className="section-item-text">{chat.title?.length > 20 ? chat.title.slice(0, 20) + '…' : chat.title || 'Untitled Chat'}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="divider-container">
              <div className="divider" />
            </div>
            <div className="section-container">
              <button className="section-header" onClick={() => toggleSection('archives')}>
                <span className="section-title">Archives</span>
                <img
                  src={`${BASE}/icons/svg-15.svg`}
                  alt="Toggle"
                  className="section-chevron"
                  style={{ transform: openSections.archives ? 'rotate(90deg)' : 'rotate(0deg)' }}
                />
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="avatar-container">
              <div className="avatar">
                <span className="avatar-initials">MH</span>
              </div>
              <div className="avatar-status" />
            </div>
            <div className="user-info">
              <span className="user-name">Matthew Hogger</span>
              <span className="user-title">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="background-effects">
          <div className="bg-ellipse bg-ellipse-1" />
          <div className="bg-ellipse bg-ellipse-2" />
          <div className="bg-ellipse bg-ellipse-3" />
          <div className="bg-ellipse bg-ellipse-4" />
          <div className="bg-ellipse bg-ellipse-5" />
          <div className="bg-ellipse bg-ellipse-6" />
        </div>
        <header className="topbar">
          <div className="logo">
            <img src={`${BASE}/icons/group-2061-1.svg`} alt="Logo" className="logo-icon" />
            <span className="logo-text">
              <span>RE</span>
              <span>INVENTION.AI</span>
            </span>
          </div>
          <div className="topbar-actions">
            <button className="topbar-btn">
              <img src={`${BASE}/icons/search-lg.svg`} alt="Search" />
            </button>
            <button className="topbar-btn">
              <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" />
            </button>
            <button className="topbar-btn" onClick={handleNotificationClick} style={{ position: 'relative' }}>
              <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" />
              {unreadCount > 0 && <img src={`${BASE}/icons/ellipse-1154.svg`} alt="" className="notification-dot-icon" />}
              {showNotifications && (
                <div className="notification-dropdown" onClick={(e) => e.stopPropagation()}>
                  <div className="notification-header">
                    <span className="notification-title">Notifications</span>
                    <button className="mark-all-read" onClick={handleMarkAllRead}>
                      Mark all read
                    </button>
                  </div>
                  <div className="notification-list">
                    {notifications.length === 0 ? (
                      <div className="notification-empty">No notifications</div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`notification-item ${!n.is_read ? 'unread' : ''}`}
                          onClick={() => handleMarkRead(n.id)}
                        >
                          <div className="notification-item-title">{n.title}</div>
                          <div className="notification-item-message">{n.message}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </button>
          </div>
        </header>
        <div className="home-content">
          <div className="hero-bubble">
            <div className="hero-bubble-inner">
              <div className="bubble-border-outer" />
              <div className="bubble-fill-1" />
              <div className="bubble-fill-2" />
              <div className="bubble-fill-3" />
              <div className="bubble-border-inner" />
            </div>
          </div>
          <div className="floating-circles">
            <div className="floating-circle floating-circle-1" />
            <img src={`${BASE}/icons/ellipse-1164-1.svg`} alt="" className="floating-circle-2-img" />
            <img src={`${BASE}/icons/ellipse-1165-1.svg`} alt="" className="floating-circle-3-img" />
            <div className="floating-circle floating-circle-4" />
            <div className="floating-ring floating-ring-1" />
            <img src={`${BASE}/icons/ellipse-1161-1.svg`} alt="" className="floating-ring-2-img" />
            <img src={`${BASE}/icons/ellipse-1163-1.svg`} alt="" className="floating-dot-img" />
          </div>
          <img src={`${BASE}/icons/ellipse-1162.svg`} alt="" className="small-dot-img" />
          <section className="hero-section">
            <div className="hero-header">
              <div className="hero-title-row">
                <h1 className="hero-title">Reinvent </h1>
                <span className="hero-subtitle">What's Next.</span>
              </div>
              <a className="library-link" onClick={() => navigate('/marketplace')}>
                <span>Library</span>
                <img src={`${BASE}/icons/arrow-3.svg`} alt="Arrow" style={{ width: 14, height: 14 }} />
              </a>
            </div>
            <div className="capability-cards">
              <div className="capability-card" onClick={() => setChatInput('Identify the next best move for my client')}>
                <div className="capability-card-inner">
                  <img src={`${BASE}/icons/dataflow-01.svg`} alt="Dataflow" className="capability-icon" />
                  <p className="capability-text">
                    Identify the <strong>next best move</strong> for your client and account
                  </p>
                </div>
              </div>
              <div className="capability-card" onClick={() => setChatInput('Surface white-space and growth opportunities')}>
                <div className="capability-card-inner">
                  <img src={`${BASE}/icons/stars-01.svg`} alt="Stars" className="capability-icon" />
                  <p className="capability-text">
                    Surface <strong>white-space and growth opportunities</strong>
                  </p>
                </div>
              </div>
              <div className="capability-card" onClick={() => setChatInput('Identify next-wave reinvention opportunities')}>
                <div className="capability-card-inner">
                  <img src={`${BASE}/icons/dataflow-01.svg`} alt="Dataflow" className="capability-icon" />
                  <p className="capability-text">
                    Identify <strong>next-wave reinvention opportunities</strong> in client processes
                  </p>
                </div>
              </div>
            </div>
            <div className="carousel-dots">
              <button className="carousel-dot active" />
              <button className="carousel-dot" />
              <button className="carousel-dot" />
            </div>
            <div className="chat-box-container">
              <div className="chat-box">
                <div className="chat-input-area">
                  <textarea
                    className="chat-input-text"
                    placeholder="Ask anything..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleChatSubmit();
                      }
                    }}
                  />
                </div>
                <div className="chat-bottom">
                  <div className="chat-dropdowns">
                    <button className="chat-dropdown">
                      <span>Agent</span>
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                        <path d="M3 4.5L6 7.5L9 4.5" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </button>
                    <button className="chat-dropdown">
                      <span>Auto</span>
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                        <path d="M3 4.5L6 7.5L9 4.5" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </button>
                  </div>
                  <div className="chat-actions">
                    <div className="add-btn-container">
                      <button className="chat-action-btn add-btn" onClick={handleAddMenuToggle} title="Add">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                          <path d="M8 3.5V12.5M3.5 8H12.5" stroke="#1D163D" strokeWidth="1" strokeLinecap="round"/>
                        </svg>
                      </button>
                      {showAddMenu && (
                        <div className="add-menu" onClick={(e) => e.stopPropagation()}>
                          <div className="add-menu-inner">
                            <div className="add-menu-section">
                              <button className="add-menu-item" onClick={handleAddFiles}>
                                <img src={`${BASE}/icons/paperclip.svg`} alt="Paperclip" style={{ width: 20, height: 20 }} />
                                <span>Add files or photos</span>
                              </button>
                              <button className="add-menu-item add-menu-item-project">
                                <img src={`${BASE}/icons/vector.svg`} alt="Folder" style={{ width: 17, height: 14 }} />
                                <span>Add to project</span>
                                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="add-menu-chevron">
                                  <path d="M7.5 5L12.5 10L7.5 15" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                              </button>
                            </div>
                            <div className="add-menu-divider" />
                            <div className="add-menu-section">
                              <button className="add-menu-item add-menu-item-active" onClick={handleCreateAgent}>
                                <div className="agent-icon">
                                  <div className="agent-icon-head" />
                                  <div className="agent-icon-body" />
                                  <div className="agent-icon-eye-left" />
                                  <div className="agent-icon-eye-right" />
                                </div>
                                <span className="add-menu-item-text-dark">Create an Agent</span>
                              </button>
                              <button className="add-menu-item add-menu-item-disabled" onClick={handleAddConnectors}>
                                <img src={`${BASE}/icons/route.svg`} alt="Route" style={{ width: 20, height: 20 }} />
                                <span className="add-menu-item-text-muted">Add Connectors</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                    <button className="chat-action-btn" title="Voice input">
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M8 1V10M8 10C6.34315 10 5 8.65685 5 7V4M8 10C9.65685 10 11 8.65685 11 7V4M5 13H11M8 10V13" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </button>
                    <button className="chat-action-btn send-btn" onClick={handleChatSubmit} disabled={isSubmitting} title="Send">
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                        <path d="M6 10V2" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round"/>
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
          <footer className="footer">
            <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
          </footer>
        </div>
      </main>
    </>
  );
};

export default Homeid2237190Page;