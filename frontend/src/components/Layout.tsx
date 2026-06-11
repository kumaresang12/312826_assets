import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BASE, list_chats, create_chat, delete_chat, list_projects, list_notifications, mark_notification_read } from '../api-client';
import type { Chat, Project, Notification } from '../types';

interface NavItem { label: string; path: string; icon: string; }
const NAV_ITEMS: NavItem[] = [
  { label: 'AI Starters', path: '/ai-starters', icon: '/icons/stars-01.svg' },
  { label: 'Dashboard', path: '/dashboard', icon: '/icons/home-05.svg' },
  { label: 'Worklist', path: '/worklist', icon: '/icons/clipboard-check.svg' },
  { label: 'Marketplace', path: '/marketplace', icon: '/icons/grid-01.svg' },
  { label: 'Favorites', path: '/favorites', icon: '/icons/layers-three-02.svg' },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivesOpen, setArchivesOpen] = useState(false);
  const [chats, setChats] = useState<Chat[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [chatsFetched, setChatsFetched] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [darkMode, setDarkMode] = useState<boolean>(() => localStorage.getItem('darkMode') === 'true');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    list_projects({ page_size: 5 }).then(r => setProjects(r.items)).catch(() => {});
  }, []);

  useEffect(() => {
    if (chatsOpen && !chatsFetched) {
      list_chats({ page_size: 5 }).then(r => { setChats(r.items); setChatsFetched(true); }).catch(() => setChatsFetched(true));
    }
  }, [chatsOpen, chatsFetched]);

  useEffect(() => { document.body.dataset.theme = darkMode ? 'dark' : 'light'; localStorage.setItem('darkMode', String(darkMode)); }, [darkMode]);

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleNewChat = async () => {
    try { await create_chat({ title: 'New Chat' }); setToast('New chat created'); navigate('/ai-starters'); }
    catch (e) { setToast((e as Error).message); }
  };

  const handleDeleteChat = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Delete this chat?')) return;
    try { await delete_chat(id); setChats(cs => cs.filter(c => c.id !== id)); setToast('Chat deleted'); }
    catch (err) { setToast((err as Error).message); }
  };

  const openNotifications = async () => {
    setNotifOpen(o => !o);
    if (!notifOpen) {
      try { const r = await list_notifications({ unread_only: false }); setNotifications(r.items); setUnreadCount(r.unread_count); }
      catch { /* ignore */ }
    }
  };

  const markRead = async (n: Notification) => {
    if (n.is_read) return;
    try { const u = await mark_notification_read(n.id, { is_read: true }); setNotifications(ns => ns.map(x => x.id === u.id ? u : x)); setUnreadCount(c => Math.max(0, c - 1)); }
    catch { /* ignore */ }
  };

  return (
    <div>
      <header className="app-header">
        <div className="app-header__brand">
          <img src={`${BASE}/icons/group-2061-3.svg`} alt="logo" className="app-header__logo-mark" />
          <span className="app-header__wordmark-text"><strong>RE</strong>INVENTION.AI</span>
        </div>
        <div className="app-header__actions">
          <button className="app-header__icon-btn" onClick={() => setToast('Search opened')} aria-label="search">
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" />
          </button>
          <button className="app-header__icon-btn" onClick={() => setDarkMode(d => !d)} aria-label="theme">
            <img src={`${BASE}/icons/moon-01.svg`} alt="theme" />
          </button>
          <button className="app-header__icon-btn" onClick={openNotifications} aria-label="notifications">
            <img src={`${BASE}/icons/bell-01.svg`} alt="bell" />
            {unreadCount > 0 && <span className="badge-dot" />}
          </button>
        </div>
        {notifOpen && (
          <div style={{ position: 'absolute', top: 64, right: 28, width: 320, background: 'var(--color-white)', border: '1px solid var(--color-border)', borderRadius: 8, boxShadow: 'var(--shadow-popover)', zIndex: 200, maxHeight: 400, overflow: 'auto' }}>
            <div style={{ padding: 12, borderBottom: '1px solid var(--color-border)', fontWeight: 500 }}>Notifications</div>
            {notifications.length === 0 ? (
              <div style={{ padding: 16, color: 'var(--color-text-muted)', fontSize: 13 }}>No notifications</div>
            ) : notifications.map(n => (
              <div key={n.id} onClick={() => markRead(n)} style={{ padding: 12, borderBottom: '1px solid var(--color-border)', cursor: 'pointer', background: n.is_read ? 'transparent' : 'rgba(70,175,184,0.08)' }}>
                <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--color-accent)' }}>{n.title}</div>
                <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 2 }}>{n.message}</div>
              </div>
            ))}
          </div>
        )}
      </header>

      <aside className="sidebar">
        <div className="sidebar__menu-rail">
          {NAV_ITEMS.map(item => {
            const active = location.pathname === item.path || (item.path === '/ai-starters' && location.pathname === '/');
            return (
              <button key={item.path} className="rail-item" onClick={() => navigate(item.path)}>
                <span className={`rail-icon ${active ? 'rail-icon--active' : ''}`}>
                  <img src={`${BASE}${item.icon}`} alt={item.label} style={{ width: 22, height: 22 }} />
                </span>
                <span className={`rail-label ${active ? 'rail-label--active' : ''}`}>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="sidebar__section">
          <button className="sidebar__section-header" onClick={() => setProjectsOpen(o => !o)}>
            <span className="sidebar__section-header-text">Projects</span>
            <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" style={{ transform: projectsOpen ? 'rotate(180deg)' : 'none', width: 16, height: 16 }} />
          </button>
          {projectsOpen && (
            <div className="sidebar__section-list">
              <button className="sidebar__item" onClick={() => navigate('/projects?create=1')}>
                <img src={`${BASE}/icons/folder-plus.svg`} alt="create" style={{ width: 14, height: 14 }} />
                <span className="sidebar__item-text">Create Project</span>
              </button>
              {projects.slice(0, 3).map(p => (
                <button key={p.id} className="sidebar__item" onClick={() => navigate(`/projects/${p.id}`)}>
                  <img src={`${BASE}/icons/folder-check.svg`} alt="folder" style={{ width: 14, height: 14 }} />
                  <span className="sidebar__item-text">{p.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="sidebar__section">
          <button className="sidebar__section-header" onClick={() => setChatsOpen(o => !o)}>
            <span className="sidebar__section-header-text">Recent Chats</span>
            <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" style={{ transform: chatsOpen ? 'rotate(180deg)' : 'none', width: 16, height: 16 }} />
          </button>
          {chatsOpen && (
            <div className="sidebar__section-list">
              <button className="sidebar__item" onClick={handleNewChat}>
                <img src={`${BASE}/icons/message-plus-circle.svg`} alt="new" style={{ width: 14, height: 14 }} />
                <span className="sidebar__item-text">Start new chat</span>
              </button>
              {chats.slice(0, 3).map(c => (
                <button key={c.id} className="sidebar__item" onClick={(e) => handleDeleteChat(c.id, e)}>
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" style={{ width: 14, height: 14 }} />
                  <span className="sidebar__item-text">{c.title}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="sidebar__section">
          <button className="sidebar__section-header" onClick={() => setArchivesOpen(o => !o)}>
            <span className="sidebar__section-header-text">Archives</span>
            <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" style={{ transform: archivesOpen ? 'rotate(0deg)' : 'rotate(-90deg)', width: 16, height: 16 }} />
          </button>
        </div>

        <div className="sidebar__user">
          <div className="sidebar__avatar-wrap">
            <span>MH</span>
            <span className="sidebar__avatar-status" />
          </div>
          <div className="sidebar__user-info">
            <span className="sidebar__user-name">Matthew Hogger</span>
            <span className="sidebar__user-role">Solution Architect</span>
          </div>
        </div>
      </aside>

      <main className="app-shell">
        <div className="app-shell__bg">
          <div className="blob blob-1" />
          <div className="blob blob-2" />
          <div className="blob blob-3" />
          <div className="blob blob-4" />
        </div>
        {children}
      </main>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}