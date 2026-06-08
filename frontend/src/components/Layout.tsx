import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import type { Project, Chat } from '../types';
import { get_projects, get_chats, create_chat, delete_chat } from '../api-client';
export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [projects, setProjects] = useState<Project[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  useEffect(() => {
    const loadSidebarData = async () => {
      try {
        const [projRes, chatRes] = await Promise.all([
          get_projects({ page_size: 3 }),
          get_chats({ page_size: 3 })
        ]);
        setProjects(projRes.items);
        setChats(chatRes.items);
      } catch (e) { console.error(e); }
    };
    loadSidebarData();
  }, []);
  const handleNewChat = async () => {
    try {
      const chat = await create_chat({ title: 'New Chat' });
      setChats(prev => [chat, ...prev].slice(0, 3));
      navigate('/dashboard');
    } catch (e) { console.error(e); }
  };
  const handleDeleteChat = async (id: string) => {
    if (!window.confirm('Delete this chat?')) return;
    try {
      await delete_chat(id);
      setChats(prev => prev.filter(c => c.id !== id));
    } catch (e) { console.error(e); }
  };
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <div className="header-logo-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="11" stroke="url(#logoGrad1)" strokeWidth="3"/>
              <circle cx="12" cy="12" r="4" stroke="url(#logoGrad2)" strokeWidth="4"/>
              <defs>
                <linearGradient id="logoGrad1" x1="0" y1="0" x2="24" y2="24">
                  <stop stopColor="#46AFB8"/><stop offset="1" stopColor="#D9A439"/>
                </linearGradient>
                <linearGradient id="logoGrad2" x1="7" y1="7" x2="17" y2="17">
                  <stop stopColor="#46AFB8"/><stop offset="1" stopColor="#D9A439"/>
                </linearGradient>
              </defs>
            </svg>
          </div>
          <div className="header-logo-text">
            <span className="header-logo-title"><span>RE</span>INVENTION.AI</span>
          </div>
        </div>
        <div className="header-actions">
          <button className="header-btn" title="Search">
            <svg viewBox="0 0 20 20"><circle cx="9" cy="9" r="6"/><path d="M14 14L18 18"/></svg>
          </button>
          <button className="header-btn" title="Theme">
            <svg viewBox="0 0 20 20"><path d="M10 2C6.5 2 3.5 4.5 3 8C2.5 11.5 4.5 15 8 16.5C5.5 15 4.5 11.5 6 8.5C7.5 5.5 11 4 14 5C12.5 3 11 2 10 2Z"/></svg>
          </button>
          <button className="header-btn" title="Notifications">
            <svg viewBox="0 0 20 20"><path d="M4 8a6 6 0 1112 0v4l2 2H2l2-2V8z"/><path d="M9 18h2"/></svg>
            <span className="header-btn-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <button className="sidebar-new-chat" onClick={handleNewChat}>
              <span className="sidebar-new-chat-icon">
                <svg viewBox="0 0 22 22"><path d="M11 2L13.5 7L19 7.5L15 11.5L16 17L11 14L6 17L7 11.5L3 7.5L8.5 7L11 2Z" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </span>
              <span style={{ fontSize: '14px', fontWeight: 500, color: '#1D163D' }}>AI Starters</span>
            </button>
          </div>
          <nav className="sidebar-nav">
            <NavLink to="/dashboard" className={`nav-item ${isActive('/dashboard') ? 'active' : ''}`}>
              <span className="nav-icon">
                <svg viewBox="0 0 22 22"><path d="M3 11L11 3L19 11V19H13V14H9V19H3V11Z"/></svg>
              </span>
              <span>Dashboard</span>
            </NavLink>
            <NavLink to="/worklist" className={`nav-item ${isActive('/worklist') ? 'active' : ''}`}>
              <span className="nav-icon">
                <svg viewBox="0 0 22 22"><rect x="4" y="4" width="14" height="14" rx="2"/><path d="M8 9H14M8 13H11"/></svg>
              </span>
              <span>Worklist</span>
            </NavLink>
            <NavLink to="/marketplace" className={`nav-item ${isActive('/marketplace') ? 'active' : ''}`}>
              <span className="nav-icon">
                <svg viewBox="0 0 22 22"><rect x="3" y="3" width="6" height="6" rx="1"/><rect x="13" y="3" width="6" height="6" rx="1"/><rect x="3" y="13" width="6" height="6" rx="1"/><rect x="13" y="13" width="6" height="6" rx="1"/></svg>
              </span>
              <span>Marketplace</span>
            </NavLink>
            <NavLink to="/projects" className={`nav-item ${isActive('/projects') ? 'active' : ''}`}>
              <span className="nav-icon">
                <svg viewBox="0 0 22 22"><path d="M2 6L11 2L20 6V16L11 20L2 16V6Z"/><path d="M11 10V20M2 6L11 10L20 6"/></svg>
              </span>
              <span>Projects</span>
            </NavLink>
            <NavLink to="/favorites" className={`nav-item ${isActive('/favorites') ? 'active' : ''}`}>
              <span className="nav-icon">
                <svg viewBox="0 0 22 22"><path d="M11 2L13.5 8H20L15 12L17 19L11 15L5 19L7 12L2 8H8.5L11 2Z"/></svg>
              </span>
              <span>Favorites</span>
            </NavLink>
          </nav>
          <div className="sidebar-section">
            <div className="sidebar-divider" />
            <button className={`sidebar-section-header ${!projectsExpanded ? 'collapsed' : ''}`} onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span>Projects</span>
              <svg viewBox="0 0 16 16"><path d="M4 6L8 10L12 6" stroke="currentColor" fill="none"/></svg>
            </button>
            {projectsExpanded && (
              <div className="sidebar-section-list">
                <button className="sidebar-section-item" onClick={() => navigate('/projects')}>
                  <svg viewBox="0 0 14 14"><rect x="1" y="2" width="11" height="9" rx="1"/><path d="M5 6V8M5 8H7"/></svg>
                  <span>Create Project</span>
                </button>
                {projects.map(p => (
                  <button key={p.id} className="sidebar-section-item" onClick={() => navigate(`/projects/${p.id}`)}>
                    <svg viewBox="0 0 14 14"><rect x="1" y="2" width="11" height="9" rx="1"/><path d="M5 6L6 8L9 5"/></svg>
                    <span>{p.name.length > 22 ? p.name.slice(0, 22) + '...' : p.name}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="sidebar-divider" />
            <button className={`sidebar-section-header ${!chatsExpanded ? 'collapsed' : ''}`} onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span>Recent Chats</span>
              <svg viewBox="0 0 16 16"><path d="M4 6L8 10L12 6" stroke="currentColor" fill="none"/></svg>
            </button>
            {chatsExpanded && (
              <div className="sidebar-section-list">
                <button className="sidebar-section-item" onClick={handleNewChat}>
                  <svg viewBox="0 0 14 14"><rect x="1" y="2" width="11" height="9" rx="1"/><path d="M5 6V8M5 8H7"/></svg>
                  <span>Start new chat</span>
                </button>
                {chats.map(c => (
                  <div key={c.id} className="sidebar-section-item" style={{ justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
                      <svg viewBox="0 0 14 14" style={{ flexShrink: 0 }}><rect x="1" y="2" width="11" height="9" rx="1"/></svg>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.title.length > 22 ? c.title.slice(0, 22) + '...' : c.title}</span>
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); handleDeleteChat(c.id); }} style={{ opacity: 0.5, padding: '2px' }}>×</button>
                  </div>
                ))}
              </div>
            )}
            <div className="sidebar-divider" />
            <button className="sidebar-section-header collapsed">
              <span>Archives</span>
              <svg viewBox="0 0 16 16"><path d="M6 4L10 8L6 12" stroke="currentColor" fill="none"/></svg>
            </button>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="sidebar-avatar">
              <div className="sidebar-avatar-img" />
              <span className="sidebar-avatar-status" />
            </div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">Matthew Hogger</div>
              <div className="sidebar-user-role">Solution Architect</div>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}