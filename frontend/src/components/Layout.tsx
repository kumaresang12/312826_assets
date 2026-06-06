import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { get_projects, get_chats, create_chat, delete_project, delete_chat, archive_chat } from '../api-client';
import type { Project, Chat } from '../types';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(false);
  const [recentProjects, setRecentProjects] = useState<Project[]>([]);
  const [recentChats, setRecentChats] = useState<Chat[]>([]);
  const [showChatPanel, setShowChatPanel] = useState(false);
  useEffect(() => {
    const loadSidebarData = async () => {
      try {
        const [projRes, chatRes] = await Promise.all([
          get_projects({ page_size: 3 }),
          get_chats({ page_size: 3, is_archived: false })
        ]);
        setRecentProjects(projRes.items);
        setRecentChats(chatRes.items);
      } catch (e) { console.error(e); }
    };
    loadSidebarData();
  }, []);
  const handleNewChat = async () => {
    try {
      const chat = await create_chat({ title: 'New Chat', project_id: null });
      setRecentChats(prev => [chat, ...prev.slice(0, 2)]);
    } catch (e) { console.error(e); }
  };
  const handleDeleteProject = async (id: string) => {
    if (!window.confirm('Delete this project?')) return;
    try {
      await delete_project(id);
      setRecentProjects(prev => prev.filter(p => p.id !== id));
    } catch (e) { console.error(e); }
  };
  const handleArchiveChat = async (id: string) => {
    try {
      await archive_chat(id);
      setRecentChats(prev => prev.filter(c => c.id !== id));
    } catch (e) { console.error(e); }
  };
  const handleDeleteChat = async (id: string) => {
    if (!window.confirm('Delete this chat?')) return;
    try {
      await delete_chat(id);
      setRecentChats(prev => prev.filter(c => c.id !== id));
    } catch (e) { console.error(e); }
  };
  const isActive = (path: string) => location.pathname === path;
  return (
    <div className="app-layout">
      <header className="header">
        <div className="logo">
          <svg className="logo-icon" viewBox="0 0 25 26" fill="none">
            <path d="M12.5 0L25 13L12.5 26L0 13L12.5 0Z" fill="#A100FF"/>
          </svg>
          <div className="logo-divider" />
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="11" stroke="url(#grad1)" strokeWidth="2"/>
            <circle cx="12" cy="12" r="4" stroke="url(#grad2)" strokeWidth="2"/>
            <defs>
              <linearGradient id="grad1" x1="0" y1="0" x2="24" y2="24"><stop stopColor="#46AFB8"/><stop offset="1" stopColor="#D9A439"/></linearGradient>
              <linearGradient id="grad2" x1="0" y1="0" x2="24" y2="24"><stop stopColor="#46AFB8"/><stop offset="1" stopColor="#D9A439"/></linearGradient>
            </defs>
          </svg>
          <span className="logo-text">REINVENTION.AI</span>
        </div>
        <div className="header-actions">
          <button className="header-btn" onClick={() => {}}>
            <svg viewBox="0 0 20 20"><circle cx="9" cy="9" r="6"/><path d="M14 14L18 18"/></svg>
          </button>
          <button className="header-btn" onClick={() => {}}>
            <svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8"/></svg>
          </button>
          <button className="header-btn" onClick={() => {}}>
            <svg viewBox="0 0 20 20"><path d="M4 4h12v10H4z"/><path d="M10 14v4"/></svg>
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <button className="new-chat-btn" onClick={handleNewChat}>
              <div className="nav-icon"><svg viewBox="0 0 22 22"><rect x="3" y="3" width="16" height="16" rx="2"/></svg></div>
              <span className="nav-label">New Chat</span>
            </button>
          </div>
          <nav className="sidebar-nav">
            <button className={`nav-button ${isActive('/') ? 'active' : ''}`} onClick={() => navigate('/')}>
              <div className="nav-icon"><svg viewBox="0 0 22 22"><path d="M3 9l8-6 8 6v10a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/><path d="M9 19v-7h4v7"/></svg></div>
              <span className="nav-label">Dashboard</span>
            </button>
            <button className={`nav-button ${isActive('/worklist') ? 'active' : ''}`} onClick={() => navigate('/worklist')}>
              <div className="nav-icon"><svg viewBox="0 0 22 22"><path d="M4 4h14v16H4z"/><path d="M8 9h6M8 13h4"/></svg></div>
              <span className="nav-label">Worklist</span>
            </button>
            <button className={`nav-button ${isActive('/marketplace') ? 'active' : ''}`} onClick={() => navigate('/marketplace')}>
              <div className="nav-icon"><svg viewBox="0 0 22 22"><rect x="3" y="3" width="6" height="6"/><rect x="13" y="3" width="6" height="6"/><rect x="3" y="13" width="6" height="6"/><rect x="13" y="13" width="6" height="6"/></svg></div>
              <span className="nav-label">Marketplace</span>
            </button>
            <button className={`nav-button ${isActive('/projects') ? 'active' : ''}`} onClick={() => navigate('/projects')}>
              <div className="nav-icon"><svg viewBox="0 0 22 22"><path d="M2 5h18v14H2z"/><path d="M8 12h6"/></svg></div>
              <span className="nav-label">Projects</span>
            </button>
            <button className={`nav-button ${isActive('/favorites') ? 'active' : ''}`} onClick={() => navigate('/favorites')}>
              <div className="nav-icon"><svg viewBox="0 0 22 22"><path d="M11 3l2.5 5 5.5.8-4 3.9.9 5.3-4.9-2.6-4.9 2.6.9-5.3-4-3.9 5.5-.8z"/></svg></div>
              <span className="nav-label">Favorites</span>
            </button>
          </nav>
        </div>
        <div className="sidebar-middle">
          <div className="divider" />
          <div className={`section-header ${!projectsExpanded ? 'collapsed' : ''}`} onClick={() => setProjectsExpanded(!projectsExpanded)}>
            <span>Projects</span>
            <svg viewBox="0 0 14 14"><path d="M4 5l3 4 3-4"/></svg>
          </div>
          {projectsExpanded && (
            <div className="section-list">
              <div className="section-item" onClick={() => {}}>
                <svg viewBox="0 0 18 18"><path d="M1 4h16v12H1z"/><path d="M9 8v4M7 10h4"/></svg>
                <span>Create Project</span>
              </div>
              {recentProjects.map(p => (
                <div key={p.id} className="section-item" onClick={() => navigate(`/projects/${p.id}`)}>
                  <svg viewBox="0 0 18 18"><path d="M1 4h16v12H1z"/><path d="M7 10h4"/></svg>
                  <span>{p.name.length > 18 ? p.name.slice(0, 18) + '…' : p.name}</span>
                </div>
              ))}
            </div>
          )}
          <div className="divider" />
          <div className={`section-header ${!chatsExpanded ? 'collapsed' : ''}`} onClick={() => setChatsExpanded(!chatsExpanded)}>
            <span>Recent Chats</span>
            <svg viewBox="0 0 14 14"><path d="M4 5l3 4 3-4"/></svg>
          </div>
          {chatsExpanded && (
            <div className="section-list">
              <div className="section-item" onClick={handleNewChat}>
                <svg viewBox="0 0 18 18"><path d="M1 4h16v12H1z"/><path d="M9 8v4M7 10h4"/></svg>
                <span>Start new chat</span>
              </div>
              {recentChats.map(c => (
                <div key={c.id} className="section-item">
                  <svg viewBox="0 0 18 18"><path d="M1 4h16v12H1z"/></svg>
                  <span>{c.title.length > 18 ? c.title.slice(0, 18) + '…' : c.title}</span>
                </div>
              ))}
            </div>
          )}
          <div className="divider" />
          <div className={`section-header ${!archivesExpanded ? 'collapsed' : ''}`} onClick={() => setArchivesExpanded(!archivesExpanded)}>
            <span>Archives</span>
            <svg viewBox="0 0 14 14"><path d="M5 4l4 3-4 3"/></svg>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="avatar-container">
              <div className="avatar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: 500, color: 'var(--color-secondary)' }}>MH</div>
              <div className="avatar-status" />
            </div>
            <div className="user-info">
              <span className="user-name">Matthew Hogger</span>
              <span className="user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">{children}</main>
      <button className="ai-chat-btn" onClick={() => setShowChatPanel(!showChatPanel)}>
        <svg viewBox="0 0 28 28"><path d="M4 4h20v16H8l-4 4V4z"/></svg>
      </button>
    </div>
  );
}