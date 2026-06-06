import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { get_projects, get_chats, create_chat, get_notifications } from '../api-client';
import type { Project, Chat, NotificationListResponse } from '../types';
export default function Layout() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(false);
  const [notifications, setNotifications] = useState<NotificationListResponse | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  useEffect(() => {
    const load = async () => {
      try {
        const [p, c] = await Promise.all([get_projects({ page_size: 3 }), get_chats({ page_size: 3 })]);
        setProjects(p.items);
        setChats(c.items);
      } catch (e) { console.error(e); }
    };
    load();
  }, []);
  const handleNewChat = async () => {
    try {
      const chat = await create_chat({ title: 'New Chat' });
      setChats(prev => [chat, ...prev.slice(0, 2)]);
    } catch (e) { console.error(e); }
  };
  const handleNotificationsClick = async () => {
    if (!showNotifications) {
      try {
        const n = await get_notifications();
        setNotifications(n);
      } catch (e) { console.error(e); }
    }
    setShowNotifications(!showNotifications);
  };
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <svg className="header-logo-icon" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="11" stroke="#000000" strokeWidth="3" fill="#FFFFFF"/>
            <circle cx="12" cy="12" r="4" stroke="#000000" strokeWidth="4" fill="#FFFFFF"/>
          </svg>
          <span className="header-logo-text">REINVENTION.AI</span>
        </div>
        <div className="header-actions">
          <button className="header-btn" title="Search">
            <svg viewBox="0 0 20 20"><circle cx="9" cy="9" r="6"/><path d="M14 14L18 18"/></svg>
          </button>
          <button className="header-btn" title="Theme">
            <svg viewBox="0 0 20 20"><path d="M10 2a8 8 0 100 16 8 8 0 000-16z"/><path d="M10 2c2 2 3 5 3 8s-1 6-3 8"/></svg>
          </button>
          <button className="header-btn" onClick={handleNotificationsClick} title="Notifications">
            <svg viewBox="0 0 20 20"><path d="M4 8a6 6 0 1112 0v4l2 2H2l2-2V8z"/><path d="M9 18h2"/></svg>
            <span className="notification-badge"></span>
          </button>
        </div>
        {showNotifications && notifications && (
          <div style={{ position: 'absolute', top: 60, right: 28, background: '#fff', border: '1px solid var(--color-border)', borderRadius: 8, padding: 16, width: 300, zIndex: 500 }}>
            <div style={{ fontWeight: 500, marginBottom: 8 }}>Notifications ({notifications.unread_count} unread)</div>
            {notifications.items.slice(0, 5).map(n => (
              <div key={n.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--color-text-secondary)', opacity: n.is_read ? 0.6 : 1 }}>
                <div style={{ fontWeight: 500, fontSize: 13 }}>{n.title}</div>
                <div style={{ fontSize: 12, color: 'var(--color-primary)' }}>{n.message}</div>
              </div>
            ))}
          </div>
        )}
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <NavLink to="/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <div className="nav-icon-wrap" style={{ background: 'var(--gradient-primary)' }}>
                <svg viewBox="0 0 22 22" style={{ stroke: '#FCFDFD' }}>
                  <path d="M11 2L13.5 7.5L19 10L13.5 12.5L11 18L8.5 12.5L3 10L8.5 7.5L11 2Z" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M17 3L18 5L20 6L18 7L17 9L16 7L14 6L16 5L17 3Z" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <span style={{ color: 'var(--color-accent)', fontWeight: 500 }}>AI Starters</span>
            </NavLink>
          </div>
          <nav className="sidebar-nav">
            <NavLink to="/dashboard" className={({ isActive }) => `nav-item ${isActive ? '' : ''}`}>
              <div className="nav-icon-wrap">
                <svg viewBox="0 0 22 22"><path d="M3 10L11 3L19 10V19H14V14H8V19H3V10Z"/></svg>
              </div>
              <span>Dashboard</span>
            </NavLink>
            <NavLink to="/worklist" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <div className="nav-icon-wrap">
                <svg viewBox="0 0 22 22"><rect x="4" y="4" width="14" height="14" rx="2"/><path d="M8 11l2 2 4-4"/></svg>
              </div>
              <span>Worklist</span>
            </NavLink>
            <NavLink to="/marketplace" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <div className="nav-icon-wrap">
                <svg viewBox="0 0 22 22"><rect x="3" y="3" width="6" height="6" rx="1"/><rect x="13" y="3" width="6" height="6" rx="1"/><rect x="3" y="13" width="6" height="6" rx="1"/><rect x="13" y="13" width="6" height="6" rx="1"/></svg>
              </div>
              <span>Marketplace</span>
            </NavLink>
            <NavLink to="/favorites" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <div className="nav-icon-wrap">
                <svg viewBox="0 0 22 22"><path d="M3 7l8-4 8 4v10l-8 4-8-4V7z"/><path d="M11 11v8"/><path d="M3 7l8 4 8-4"/></svg>
              </div>
              <span>Favorites</span>
            </NavLink>
          </nav>
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span>Projects</span>
              <svg viewBox="0 0 16 16" style={{ transform: projectsExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}><path d="M4 6l4 4 4-4" stroke="var(--color-primary)" fill="none"/></svg>
            </div>
            {projectsExpanded && (
              <div>
                <div className="sidebar-item" onClick={() => navigate('/projects')}>
                  <svg viewBox="0 0 14 14"><path d="M7 3v8M3 7h8"/><rect x="1" y="1" width="12" height="10" rx="1"/></svg>
                  <span>Create Project</span>
                </div>
                {projects.map(p => (
                  <div key={p.id} className="sidebar-item" onClick={() => navigate(`/projects/${p.id}`)}>
                    <svg viewBox="0 0 14 14"><rect x="1" y="1" width="12" height="10" rx="1"/><path d="M4 7l2 2 4-4"/></svg>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name.length > 22 ? p.name.slice(0, 22) + '...' : p.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span>Recent Chats</span>
              <svg viewBox="0 0 16 16" style={{ transform: chatsExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}><path d="M4 6l4 4 4-4" stroke="var(--color-primary)" fill="none"/></svg>
            </div>
            {chatsExpanded && (
              <div>
                <div className="sidebar-item" onClick={handleNewChat}>
                  <svg viewBox="0 0 14 14"><circle cx="7" cy="7" r="5"/><path d="M7 5v4M5 7h4"/></svg>
                  <span>Start new chat</span>
                </div>
                {chats.map(c => (
                  <div key={c.id} className="sidebar-item">
                    <svg viewBox="0 0 14 14"><circle cx="7" cy="7" r="5"/></svg>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.title.length > 22 ? c.title.slice(0, 22) + '...' : c.title}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setArchivesExpanded(!archivesExpanded)}>
              <span>Archives</span>
              <svg viewBox="0 0 16 16" style={{ transform: archivesExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }}><path d="M6 4l4 4-4 4" stroke="var(--color-primary)" fill="none"/></svg>
            </div>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="user-avatar">
            <div className="user-avatar-status"></div>
          </div>
          <div className="user-info">
            <span className="user-name">Matthew Hogger</span>
            <span className="user-role">Solution Architect</span>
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