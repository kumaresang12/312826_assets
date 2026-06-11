import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BASE, create_chat, create_project, delete_chat, delete_project, get_chats, get_clients, get_notifications, get_projects, mark_notification_read, update_user_preferences } from '../api-client';
import type { Chat, Client, Notification, Project } from '../types';

interface LayoutProps { children: React.ReactNode; }

const NAV = [
  { path: '/ai-starters', label: 'AI Starters', icon: 'stars-01.svg', primary: true },
  { path: '/dashboard', label: 'Dashboard', icon: 'home-05.svg' },
  { path: '/worklist', label: 'Worklist', icon: 'clipboard-check.svg' },
  { path: '/marketplace', label: 'Marketplace', icon: 'grid-01.svg' },
  { path: '/favorites', label: 'Favorites', icon: 'layers-three-02.svg' },
];

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivesOpen, setArchivesOpen] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [showCreateProject, setShowCreateProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectClient, setNewProjectClient] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQ, setSearchQ] = useState('');
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    get_projects({ page_size: 5 }).then(r => setProjects(r.items)).catch(() => {});
    get_chats().then(setChats).catch(() => {});
    get_clients().then(setClients).catch(() => {});
    get_notifications().then(r => { setNotifications(r.items); setUnreadCount(r.unread_count); }).catch(() => {});
  }, []);

  useEffect(() => {
    if (toast) { const t = setTimeout(() => setToast(null), 2500); return () => clearTimeout(t); }
  }, [toast]);

  const handleNewChat = async () => {
    try { const c = await create_chat({ title: 'New chat' }); setChats(p => [c, ...p]); setToast('Chat created'); navigate('/ai-starters'); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName || !newProjectClient) return;
    try {
      const p = await create_project({ name: newProjectName, client_id: newProjectClient });
      setProjects(prev => [p, ...prev]);
      setShowCreateProject(false); setNewProjectName(''); setNewProjectClient('');
      setToast('Project created');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDeleteProject = async (id: string) => {
    if (!window.confirm('Delete this project?')) return;
    try { await delete_project(id); setProjects(p => p.filter(x => x.id !== id)); setToast('Project deleted'); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleDeleteChat = async (id: string) => {
    if (!window.confirm('Delete this chat?')) return;
    try { await delete_chat(id); setChats(p => p.filter(x => x.id !== id)); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleNotifClick = async (n: Notification) => {
    if (!n.read) {
      try {
        const u = await mark_notification_read(n.id, true);
        setNotifications(prev => prev.map(x => x.id === u.id ? u : x));
        setUnreadCount(c => Math.max(0, c - 1));
      } catch (e) { setToast((e as Error).message); }
    }
    if (n.link_url) navigate(n.link_url);
    setShowNotifications(false);
  };
  const handleThemeToggle = async () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    try { await update_user_preferences({ theme: next }); }
    catch { /* ignore */ }
  };

  const isActive = (p: string) => location.pathname === p || (p !== '/' && location.pathname.startsWith(p));

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand" onClick={() => navigate('/ai-starters')} style={{ cursor: 'pointer' }}>
          <img className="brand-logo" src={`${BASE}/icons/group-2061-3.svg`} alt="logo" style={{ width: 24, height: 24 }} />
          <span className="brand-name">REINVENTION.AI</span>
        </div>
        <div className="header-actions">
          <button className="header-icon-btn" onClick={() => setShowSearch(true)} aria-label="Search">
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" />
          </button>
          <button className="header-icon-btn" onClick={handleThemeToggle} aria-label="Theme">
            <img src={`${BASE}/icons/moon-01.svg`} alt="theme" />
          </button>
          <button className="header-icon-btn" onClick={() => setShowNotifications(s => !s)} aria-label="Notifications">
            <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" />
            {unreadCount > 0 && <span className="dot" />}
          </button>
        </div>
      </header>

      <aside className="app-sidebar">
        <nav className="sidebar-nav-v2">
          {NAV.map(item => {
            const active = isActive(item.path);
            return (
              <button
                key={item.path}
                className={`sb-row ${active ? 'active' : ''} ${item.primary ? 'primary' : ''}`}
                onClick={() => navigate(item.path)}
              >
                <span className={`sb-icon ${item.primary ? 'gradient' : ''}`}>
                  <img src={`${BASE}/icons/${item.icon}`} alt={item.label} style={{ width: 22, height: 22 }} />
                </span>
                <span className={`sb-label ${active || item.primary ? 'strong' : ''}`}>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-scroll">
          <div className="sb-divider" />

          <div className="sb-section">
            <button className="sb-section-header" onClick={() => setProjectsOpen(o => !o)}>
              <span>Projects</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" style={{ width: 16, height: 16, transform: projectsOpen ? 'rotate(180deg)' : 'none' }} />
            </button>
            {projectsOpen && (
              <div className="sb-section-list">
                <button className="sb-sub-row" onClick={() => setShowCreateProject(true)}>
                  <img src={`${BASE}/icons/folder-plus.svg`} alt="add" style={{ width: 14, height: 14 }} />
                  <span className="sb-sub-text">Create Project</span>
                </button>
                {projects.slice(0, 3).map(p => (
                  <div key={p.id} className="sb-sub-row" style={{ cursor: 'pointer' }} onClick={() => navigate(`/projects/${p.id}`)}>
                    <img src={`${BASE}/icons/folder-check.svg`} alt="project" style={{ width: 14, height: 14 }} />
                    <span className="sb-sub-text">{p.name}</span>
                    <button onClick={(e) => { e.stopPropagation(); handleDeleteProject(p.id); }} style={{ color: 'var(--color-primary)', padding: 4 }}>×</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="sb-divider" />

          <div className="sb-section">
            <button className="sb-section-header" onClick={() => setChatsOpen(o => !o)}>
              <span>Recent Chats</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" style={{ width: 16, height: 16, transform: chatsOpen ? 'rotate(180deg)' : 'none' }} />
            </button>
            {chatsOpen && (
              <div className="sb-section-list">
                <button className="sb-sub-row" onClick={handleNewChat}>
                  <img src={`${BASE}/icons/message-plus-circle.svg`} alt="add" style={{ width: 14, height: 14 }} />
                  <span className="sb-sub-text">Start new chat</span>
                </button>
                {chats.slice(0, 3).map(c => (
                  <div key={c.id} className="sb-sub-row">
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" style={{ width: 14, height: 14 }} />
                    <span className="sb-sub-text">{c.title}</span>
                    <button onClick={() => handleDeleteChat(c.id)} style={{ color: 'var(--color-primary)', padding: 4 }}>×</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="sb-divider" />

          <div className="sb-section">
            <button className="sb-section-header" onClick={() => setArchivesOpen(o => !o)}>
              <span>Archives</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" style={{ width: 16, height: 16, transform: archivesOpen ? 'rotate(180deg)' : 'rotate(-90deg)' }} />
            </button>
            {archivesOpen && <div style={{ font: '400 12px/18px Graphik, Inter', color: 'var(--color-primary)', padding: '8px 24px' }}>No archived items</div>}
          </div>
        </div>

        <div className="sidebar-user" onClick={() => navigate('/profile')} style={{ cursor: 'pointer' }}>
          <div className="user-avatar-wrap">
            <div className="user-avatar" style={{ background: 'linear-gradient(180deg, #B7A8F9, #FFD2D4)' }}>MH</div>
            <span className="user-status" />
          </div>
          <div>
            <div className="user-name">Matthew Hogger</div>
            <div className="user-role">Solution Architect</div>
          </div>
        </div>
      </aside>

      <main className="app-main">
        <div className="main-inner">{children}</div>
        <footer className="app-footer">© 2026 Accenture. All rights reserved.</footer>
      </main>

      {showCreateProject && (
        <div className="drawer-overlay" onClick={() => setShowCreateProject(false)}>
          <div style={{ background: '#fff', borderRadius: 12, padding: 24, width: 400, margin: '15vh auto', position: 'relative' }} onClick={e => e.stopPropagation()}>
            <h3 style={{ margin: 0, font: '500 18px/24px Inter', color: 'var(--color-secondary)' }}>Create Project</h3>
            <form onSubmit={handleCreateProject} style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <label style={{ font: '400 13px/20px Inter' }}>Name
                <input value={newProjectName} onChange={e => setNewProjectName(e.target.value)} required maxLength={200} style={{ width: '100%', padding: 10, border: '1px solid var(--color-border)', borderRadius: 8, marginTop: 4 }} />
              </label>
              <label style={{ font: '400 13px/20px Inter' }}>Client
                <select value={newProjectClient} onChange={e => setNewProjectClient(e.target.value)} required style={{ width: '100%', padding: 10, border: '1px solid var(--color-border)', borderRadius: 8, marginTop: 4 }}>
                  <option value="">Select a client</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
                <button type="button" onClick={() => setShowCreateProject(false)} style={{ padding: '10px 16px', borderRadius: 8, border: '1px solid var(--color-border)' }}>Cancel</button>
                <button type="submit" style={{ padding: '10px 16px', borderRadius: 8, background: 'var(--color-secondary)', color: '#fff' }}>Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showNotifications && (
        <div className="drawer-overlay" onClick={() => setShowNotifications(false)}>
          <div style={{ position: 'absolute', top: 70, right: 28, width: 360, background: '#fff', borderRadius: 12, boxShadow: '0 8px 24px rgba(0,0,0,0.15)', maxHeight: 480, overflow: 'auto' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: 16, borderBottom: '1px solid var(--color-border)', font: '500 14px/20px Inter' }}>Notifications</div>
            {notifications.length === 0 ? <div style={{ padding: 20, color: 'var(--color-primary)' }}>No notifications</div> :
              notifications.map(n => (
                <div key={n.id} onClick={() => handleNotifClick(n)} style={{ padding: 12, borderBottom: '1px solid var(--color-border)', cursor: 'pointer', background: n.read ? '#fff' : 'rgba(89,192,183,0.06)' }}>
                  <div style={{ font: '500 13px/20px Inter', color: 'var(--color-secondary)' }}>{n.title}</div>
                  <div style={{ font: '400 12px/18px Inter', color: 'var(--color-primary)' }}>{n.message}</div>
                </div>
              ))
            }
          </div>
        </div>
      )}

      {showSearch && (
        <div className="drawer-overlay" onClick={() => setShowSearch(false)}>
          <div style={{ background: '#fff', borderRadius: 12, padding: 16, width: 600, margin: '12vh auto' }} onClick={e => e.stopPropagation()}>
            <input autoFocus value={searchQ} onChange={e => setSearchQ(e.target.value)} placeholder="Search everywhere..." style={{ width: '100%', padding: 12, border: '1px solid var(--color-border)', borderRadius: 8, font: '400 14px/20px Inter' }} />
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}