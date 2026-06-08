import { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { get_projects, get_chats, create_chat } from '../api-client';
import type { Project, Chat } from '../types';
export default function Layout() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [sections, setSections] = useState({ projects: true, recentChats: true, archives: false });
  useEffect(() => {
    const loadData = async () => {
      try {
        const [projRes, chatRes] = await Promise.all([get_projects({ page_size: 5 }), get_chats({ page_size: 5 })]);
        setProjects(projRes.items);
        setChats(chatRes.items);
      } catch (e) { console.error(e); }
    };
    loadData();
  }, []);
  const handleNewChat = async () => {
    try {
      await create_chat({ title: 'New Chat' });
    } catch (e) { console.error(e); }
  };
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <svg className="header-logo-icon" viewBox="0 0 25 26" fill="none"><path d="M12.5 0L25 26H0L12.5 0Z" fill="#A100FF"/></svg>
          <div className="header-logo-divider" />
          <div className="header-logo-text">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="11" stroke="url(#g1)" strokeWidth="2"/><circle cx="12" cy="12" r="4" stroke="url(#g2)" strokeWidth="2"/><defs><linearGradient id="g1" x1="0" y1="0" x2="24" y2="24"><stop stopColor="#46AFB8"/><stop offset="1" stopColor="#D9A439"/></linearGradient><linearGradient id="g2" x1="7" y1="7" x2="17" y2="17"><stop stopColor="#46AFB8"/><stop offset="1" stopColor="#D9A439"/></linearGradient></defs></svg>
            <span style={{fontWeight:500,fontSize:14,color:'var(--color-accent)'}}>REINVENTION.AI</span>
          </div>
        </div>
        <div className="header-actions">
          <button className="header-btn"><svg width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="9" cy="9" r="7" stroke="currentColor" strokeWidth="2"/><path d="M14 14L18 18" stroke="currentColor" strokeWidth="2"/></svg></button>
          <button className="header-btn"><svg width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="2"/></svg></button>
          <button className="header-btn"><svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M4 3H16V14L10 18L4 14V3Z" stroke="currentColor" strokeWidth="2"/></svg><span className="header-notification-badge"/></button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <button className="sidebar-btn" onClick={handleNewChat}>
              <span className="sidebar-btn-icon"><img src="/icons/ai-starters.svg" alt="New Chat" style={{width:34,height:34}} /></span>
              <span className="sidebar-btn-text">New Chat</span>
            </button>
          </div>
          <nav className="sidebar-nav">
            <NavLink to="/dashboard" className={({isActive}) => `sidebar-btn ${isActive ? 'active' : ''}`}>
              <span className="sidebar-btn-icon"><svg width="22" height="22" viewBox="0 0 22 22" fill="none"><path d="M3 8L11 2L19 8V19H3V8Z" stroke="currentColor" strokeWidth="1.5"/><path d="M8 19V11H14V19" stroke="currentColor" strokeWidth="1.5"/></svg></span>
              <span className="sidebar-btn-text">Dashboard</span>
            </NavLink>
            <NavLink to="/worklist" className={({isActive}) => `sidebar-btn ${isActive ? 'active' : ''}`}>
              <span className="sidebar-btn-icon"><svg width="22" height="22" viewBox="0 0 22 22" fill="none"><rect x="4" y="4" width="14" height="14" rx="2" stroke="currentColor" strokeWidth="2"/><path d="M8 11L10 13L14 9" stroke="currentColor" strokeWidth="2"/></svg></span>
              <span className="sidebar-btn-text">Worklist</span>
            </NavLink>
            <NavLink to="/marketplace" className={({isActive}) => `sidebar-btn ${isActive ? 'active' : ''}`}>
              <span className="sidebar-btn-icon"><svg width="22" height="22" viewBox="0 0 22 22" fill="none"><rect x="3" y="3" width="6" height="6" stroke="currentColor" strokeWidth="1.5"/><rect x="13" y="3" width="6" height="6" stroke="currentColor" strokeWidth="1.5"/><rect x="3" y="13" width="6" height="6" stroke="currentColor" strokeWidth="1.5"/><rect x="13" y="13" width="6" height="6" stroke="currentColor" strokeWidth="1.5"/></svg></span>
              <span className="sidebar-btn-text">Marketplace</span>
            </NavLink>
            <NavLink to="/projects" className={({isActive}) => `sidebar-btn ${isActive ? 'active' : ''}`}>
              <span className="sidebar-btn-icon"><svg width="22" height="22" viewBox="0 0 22 22" fill="none"><path d="M2 6H20V18H2V6Z" stroke="currentColor" strokeWidth="1.5"/><path d="M6 6V4H16V6" stroke="currentColor" strokeWidth="1.5"/></svg></span>
              <span className="sidebar-btn-text">Projects</span>
            </NavLink>
            <NavLink to="/favorites" className={({isActive}) => `sidebar-btn ${isActive ? 'active' : ''}`}>
              <span className="sidebar-btn-icon"><svg width="22" height="22" viewBox="0 0 22 22" fill="none"><path d="M11 4L13 9H18L14 12L16 18L11 14L6 18L8 12L4 9H9L11 4Z" stroke="currentColor" strokeWidth="1.5"/></svg></span>
              <span className="sidebar-btn-text">Favorites</span>
            </NavLink>
          </nav>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setSections(s => ({...s, projects: !s.projects}))}>
              <span>Projects</span>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d={sections.projects ? "M4 5L7 9L10 5" : "M5 4L9 7L5 10"} stroke="currentColor" strokeWidth="1.5"/></svg>
            </div>
            {sections.projects && (
              <div>
                <div className="sidebar-project-item" onClick={() => navigate('/projects')}>
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M9 4V14M4 9H14" stroke="currentColor" strokeWidth="1.5"/><rect x="1" y="2" width="16" height="14" rx="2" stroke="currentColor" strokeWidth="1.5"/></svg>
                  <span>Create Project</span>
                </div>
                {projects.slice(0, 3).map(p => (
                  <div key={p.id} className="sidebar-project-item" onClick={() => navigate(`/projects/${p.id}`)}>
                    <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><rect x="1" y="2" width="16" height="14" rx="2" stroke="currentColor" strokeWidth="1.5"/><path d="M5 8H13M5 11H10" stroke="currentColor" strokeWidth="1.5"/></svg>
                    <span>{p.name.length > 18 ? p.name.slice(0, 18) + '…' : p.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setSections(s => ({...s, recentChats: !s.recentChats}))}>
              <span>Recent Chats</span>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d={sections.recentChats ? "M4 5L7 9L10 5" : "M5 4L9 7L5 10"} stroke="currentColor" strokeWidth="1.5"/></svg>
            </div>
            {sections.recentChats && (
              <div>
                <div className="sidebar-chat-item" onClick={handleNewChat}>
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M9 4V14M4 9H14" stroke="currentColor" strokeWidth="1.5"/><rect x="1" y="2" width="16" height="14" rx="2" stroke="currentColor" strokeWidth="1.5"/></svg>
                  <span>Start new chat</span>
                </div>
                {chats.slice(0, 3).map(c => (
                  <div key={c.id} className="sidebar-chat-item">
                    <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><rect x="1" y="2" width="16" height="14" rx="2" stroke="currentColor" strokeWidth="1.5"/></svg>
                    <span>{c.title.length > 18 ? c.title.slice(0, 18) + '…' : c.title}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setSections(s => ({...s, archives: !s.archives}))}>
              <span>Archives</span>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d={sections.archives ? "M4 5L7 9L10 5" : "M5 4L9 7L5 10"} stroke="currentColor" strokeWidth="1.5"/></svg>
            </div>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-avatar">
            <div className="sidebar-avatar-img" />
            <span className="sidebar-avatar-status" />
          </div>
          <div className="sidebar-user-info">
            <span className="sidebar-user-name">Matthew Hogger</span>
            <span className="sidebar-user-role">Solution Architect</span>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <Outlet />
        <footer className="footer">© 2026 Accenture. All rights reserved.</footer>
      </main>
      <button className="chat-fab" onClick={handleNewChat}>
        <img src="/icons/ai-chat.svg" alt="AI Chat" style={{width:28,height:28}} />
      </button>
    </div>
  );
}