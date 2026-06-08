import { useState, useEffect } from 'react';
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { get_projects, get_chats, create_chat } from '../api-client';
import type { Project, Chat } from '../types';
export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(false);
  useEffect(() => {
    const load = async () => {
      try {
        const [projRes, chatRes] = await Promise.all([
          get_projects({ is_archived: false, page_size: 10 }),
          get_chats({ is_archived: false, page_size: 10 }),
        ]);
        setProjects(projRes.items);
        setChats(chatRes.items);
      } catch (e) { console.error(e); }
    };
    load();
  }, []);
  const handleNewChat = async () => {
    try {
      const chat = await create_chat({ title: 'New Chat' });
      navigate(`/chat/${chat.id}`);
    } catch (e) { console.error(e); }
  };
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <div className="header-logo-circles">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="#000000" strokeWidth="3" fill="#FFFFFF" />
              <circle cx="12" cy="12" r="5" stroke="#000000" strokeWidth="4" fill="#FFFFFF" />
            </svg>
          </div>
          <span style={{ fontWeight: 400, fontSize: '17px', color: 'var(--color-accent)', marginLeft: 14, fontFamily: 'var(--font-family-inclusive)', letterSpacing: '-0.51px' }}>REINVENTION.AI</span>
        </div>
        <div className="header-actions">
          <button className="header-action-btn" aria-label="Search">
            <svg viewBox="0 0 20 20"><circle cx="9" cy="9" r="6" /><line x1="13.5" y1="13.5" x2="17" y2="17" /></svg>
          </button>
          <button className="header-action-btn" aria-label="Theme">
            <svg viewBox="0 0 20 20"><path d="M10 2a8 8 0 108 8c0-1-.2-2-.5-2.8A5.5 5.5 0 0110 2z" /></svg>
          </button>
          <button className="header-action-btn" aria-label="Notifications">
            <svg viewBox="0 0 20 20"><path d="M4 8a6 6 0 1112 0v4l2 2H2l2-2V8z" /><path d="M9 18h2" /></svg>
            <span className="header-notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div style={{ padding: '25px 18px 0' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start' }}>
              <NavLink to="/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} style={{ padding: 0 }}>
                <span className="nav-icon-wrap" style={{ width: 35, height: 35, borderRadius: 18 }}>
                  <svg viewBox="0 0 22 22" width="22" height="22"><path d="M11 2l3 3.5 4-.5-1 4 3 3-3 3 1 4-4-.5-3 3.5-3-3.5-4 .5 1-4-3-3 3-3-1-4 4 .5z" /></svg>
                </span>
                <span style={{ fontWeight: location.pathname === '/dashboard' ? 500 : 400 }}>AI Starters</span>
              </NavLink>
              <nav style={{ display: 'flex', flexDirection: 'column', gap: 23, paddingLeft: 6 }}>
                <NavLink to="/dashboard" className="nav-item" style={{ padding: 0, gap: 42 }}>
                  <svg viewBox="0 0 22 22" width="22" height="22" style={{ stroke: 'var(--color-primary)' }}><path d="M3 11l8-8 8 8" /><path d="M5 10v9a1 1 0 001 1h10a1 1 0 001-1v-9" /></svg>
                  <span>Dashboard</span>
                </NavLink>
                <NavLink to="/worklist" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} style={{ padding: 0, gap: 42 }}>
                  <svg viewBox="0 0 22 22" width="22" height="22"><rect x="4" y="3" width="14" height="16" rx="2" /><path d="M8 8h6M8 12h4" /></svg>
                  <span>Worklist</span>
                </NavLink>
                <NavLink to="/marketplace" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} style={{ padding: 0, gap: 42 }}>
                  <svg viewBox="0 0 22 22" width="22" height="22"><rect x="3" y="3" width="6" height="6" rx="1" /><rect x="13" y="3" width="6" height="6" rx="1" /><rect x="3" y="13" width="6" height="6" rx="1" /><rect x="13" y="13" width="6" height="6" rx="1" /></svg>
                  <span>Marketplace</span>
                </NavLink>
                <NavLink to="/favorites" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} style={{ padding: 0, gap: 42 }}>
                  <svg viewBox="0 0 22 22" width="22" height="22"><path d="M4 6a2 2 0 012-2h10a2 2 0 012 2v14l-7-4-7 4V6z" /></svg>
                  <span>Favorites</span>
                </NavLink>
              </nav>
            </div>
          </div>
          <div className="sidebar-divider" style={{ margin: '12px 0' }} />
          <button className={`sidebar-section-header ${!projectsExpanded ? 'collapsed' : ''}`} onClick={() => setProjectsExpanded(!projectsExpanded)}>
            <span>Projects</span>
            <svg viewBox="0 0 16 16"><path d="M4 6l4 4 4-4" /></svg>
          </button>
          {projectsExpanded && (
            <div className="sidebar-project-list">
              <button className="sidebar-project-item" onClick={() => navigate('/projects')}>
                <svg viewBox="0 0 14 14"><rect x="1" y="2" width="12" height="10" rx="1" /><path d="M7 5v4M5 7h4" /></svg>
                <span>Create Project</span>
              </button>
              {projects.map(p => (
                <button key={p.id} className="sidebar-project-item" onClick={() => navigate(`/projects/${p.id}`)}>
                  <svg viewBox="0 0 14 14"><rect x="1" y="2" width="12" height="10" rx="1" /><path d="M5 7h4" /></svg>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name.length > 24 ? p.name.slice(0, 24) + '...' : p.name}</span>
                </button>
              ))}
            </div>
          )}
          <div className="sidebar-divider" style={{ margin: '12px 0' }} />
          <button className={`sidebar-section-header ${!chatsExpanded ? 'collapsed' : ''}`} onClick={() => setChatsExpanded(!chatsExpanded)}>
            <span>Recent Chats</span>
            <svg viewBox="0 0 16 16"><path d="M4 6l4 4 4-4" /></svg>
          </button>
          {chatsExpanded && (
            <div className="sidebar-chat-list">
              <button className="sidebar-chat-item" onClick={handleNewChat}>
                <svg viewBox="0 0 14 14"><circle cx="7" cy="7" r="6" /><path d="M7 4v6M4 7h6" /></svg>
                <span>Start new chat</span>
              </button>
              {chats.map(c => (
                <button key={c.id} className="sidebar-chat-item" onClick={() => navigate(`/chat/${c.id}`)}>
                  <svg viewBox="0 0 14 14"><path d="M2 3a1 1 0 011-1h8a1 1 0 011 1v7a1 1 0 01-1 1H5l-2 2V11H3a1 1 0 01-1-1V3z" /></svg>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.title.length > 24 ? c.title.slice(0, 24) + '...' : c.title}</span>
                </button>
              ))}
            </div>
          )}
          <div className="sidebar-divider" style={{ margin: '12px 0' }} />
          <button className={`sidebar-section-header ${!archivesExpanded ? 'collapsed' : ''}`} onClick={() => setArchivesExpanded(!archivesExpanded)}>
            <span>Archives</span>
            <svg viewBox="0 0 16 16" style={{ transform: archivesExpanded ? 'rotate(0)' : 'rotate(-90deg)' }}><path d="M6 4l4 4-4 4" /></svg>
          </button>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-avatar">
            <span className="sidebar-avatar-status" />
          </div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">Matthew Hogger</div>
            <div className="sidebar-user-role">Solution Architect</div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <Outlet />
        <footer className="footer">© 2026 Accenture. All rights reserved.</footer>
      </main>
    </div>
  );
}