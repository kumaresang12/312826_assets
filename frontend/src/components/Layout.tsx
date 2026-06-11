import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  list_chats, create_chat, update_chat, delete_chat,
  list_projects, list_notifications, mark_notification_read
} from '../api-client';
import type { Chat, Project, Notification } from '../types';

const ICON = (n: string) => `${import.meta.env.BASE_URL}icons/${n}`;

interface NavItem { label: string; path: string; icon: string; }
const NAV_ITEMS: NavItem[] = [
  { label: 'AI Starters', path: '/dashboard', icon: 'stars-01.svg', isStarter: true } as NavItem & { isStarter?: boolean },
  { label: 'Dashboard', path: '/dashboard', icon: 'home-05.svg' },
  { label: 'Worklist', path: '/worklist', icon: 'clipboard-check.svg' },
  { label: 'Marketplace', path: '/marketplace', icon: 'grid-01.svg' },
  { label: 'Favorites', path: '/favorites', icon: 'layers-three-02.svg' },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [openSidebar, setOpenSidebar] = useState({ projects: true, recentChats: true, archives: false });
  const [projects, setProjects] = useState<Project[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [archivedChats, setArchivedChats] = useState<Chat[]>([]);
  const [notifs, setNotifs] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const [showNotifs, setShowNotifs] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    list_projects({ page_size: 5 }).then(r => setProjects(r.items)).catch(() => {});
    list_chats({ archived: false, page_size: 5 }).then(r => setChats(r.items)).catch(() => {});
    list_notifications({ page_size: 10 }).then(r => { setNotifs(r.items); setUnread(r.unread_count); }).catch(() => {});
  }, []);

  useEffect(() => {
    if (toast) { const t = setTimeout(() => setToast(null), 2500); return () => clearTimeout(t); }
  }, [toast]);

  useEffect(() => {
    if (openSidebar.archives && archivedChats.length === 0) {
      list_chats({ archived: true, page_size: 10 }).then(r => setArchivedChats(r.items)).catch(() => {});
    }
  }, [openSidebar.archives, archivedChats.length]);

  const handleNewChat = async () => {
    try {
      const chat = await create_chat({ title: 'New Chat' });
      setChats(prev => [chat, ...prev]);
      setToast('Chat created');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleDeleteChat = async (id: string) => {
    if (!window.confirm('Delete this chat?')) return;
    try {
      await delete_chat(id);
      setChats(prev => prev.filter(c => c.id !== id));
      setToast('Chat deleted');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleArchiveChat = async (id: string) => {
    try {
      await update_chat(id, { archived: true });
      setChats(prev => prev.filter(c => c.id !== id));
      setToast('Chat archived');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleNotifClick = async (n: Notification) => {
    if (n.read) return;
    try {
      await mark_notification_read(n.id, { read: true });
      setNotifs(prev => prev.map(x => x.id === n.id ? { ...x, read: true } : x));
      setUnread(u => Math.max(0, u - 1));
    } catch (e) { setToast((e as Error).message); }
  };

  const isActive = (path: string, label: string) => {
    if (label === 'AI Starters') return location.pathname === '/dashboard' || location.pathname === '/';
    if (path === '/dashboard') return false;
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  return (
    <div className="app-shell" style={dark ? { filter: 'invert(0.92) hue-rotate(180deg)' } : {}}>
      <header className="app-header">
        <div className="app-header__logo">
          <img src={ICON('group-2061-3.svg')} alt="logo" style={{ width: 24, height: 24 }} />
          <span className="app-header__brand"><span className="app-header__brand-bold">RE</span>INVENTION.AI</span>
        </div>
        <div className="app-header__actions">
          <button className="app-header__icon-btn" onClick={() => {
            const el = document.querySelector<HTMLInputElement>('.worklist-search__input, .dash-composer__input');
            el?.focus();
          }} aria-label="Search">
            <img src={ICON('search-lg.svg')} alt="search" style={{ width: 20, height: 20 }} />
          </button>
          <button className="app-header__icon-btn" onClick={() => setDark(d => !d)} aria-label="Theme">
            <img src={ICON('moon-01.svg')} alt="theme" style={{ width: 20, height: 20 }} />
          </button>
          <button className="app-header__icon-btn" onClick={() => setShowNotifs(s => !s)} aria-label="Notifications">
            <img src={ICON('bell-01.svg')} alt="notifications" style={{ width: 20, height: 20 }} />
            {unread > 0 && <span className="app-header__notify-dot" />}
          </button>
        </div>
      </header>

      {showNotifs && (
        <div className="notif-dropdown">
          <div className="notif-dropdown__header">Notifications ({unread} unread)</div>
          {notifs.length === 0 && <div className="notif-item">No notifications</div>}
          {notifs.map(n => (
            <div key={n.id}
              className={`notif-item ${n.read ? 'notif-item--read' : ''}`}
              onClick={() => handleNotifClick(n)}>
              <div className="notif-item__title">{n.title}</div>
              <div className="notif-item__msg">{n.message}</div>
            </div>
          ))}
        </div>
      )}

      <aside className="app-sidebar">
        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const isStarter = (item as NavItem & { isStarter?: boolean }).isStarter;
            const active = isStarter || isActive(item.path, item.label);
            return (
              <button key={item.label} className={`sidebar-nav-item ${active ? 'sidebar-nav-item--active' : ''}`}
                onClick={() => navigate(item.path)}>
                <div className={`sidebar-icon-circle ${isStarter ? 'sidebar-icon-circle--gradient' : ''}`}>
                  <img src={ICON(item.icon)} alt={item.label}
                       style={{ width: 22, height: 22, filter: isStarter ? 'brightness(0) invert(1)' : 'none' }} />
                </div>
                <span className={`sidebar-label ${isStarter ? 'sidebar-label--active' : ''}`}>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-divider" />

        <div className="sidebar-section">
          <div className="sidebar-section__header" onClick={() => setOpenSidebar(s => ({ ...s, projects: !s.projects }))}>
            <span>Projects</span>
            <img src={ICON('chevron-down.svg')} alt="toggle"
                 className={`sidebar-section__chev ${!openSidebar.projects ? 'sidebar-section__chev--collapsed' : ''}`}
                 style={{ width: 14, height: 14 }} />
          </div>
          {openSidebar.projects && (
            <div className="sidebar-section__items">
              <button className="sidebar-section__item" onClick={() => navigate('/projects')}>
                <img src={ICON('folder-plus.svg')} alt="create" />
                <span className="sidebar-section__item-text">Create Project</span>
              </button>
              {projects.slice(0, 3).map(p => (
                <button key={p.id} className="sidebar-section__item" onClick={() => navigate(`/projects/${p.id}`)}>
                  <img src={ICON('folder-check.svg')} alt="project" />
                  <span className="sidebar-section__item-text">{p.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="sidebar-divider" />

        <div className="sidebar-section">
          <div className="sidebar-section__header" onClick={() => setOpenSidebar(s => ({ ...s, recentChats: !s.recentChats }))}>
            <span>Recent Chats</span>
            <img src={ICON('chevron-down.svg')} alt="toggle"
                 className={`sidebar-section__chev ${!openSidebar.recentChats ? 'sidebar-section__chev--collapsed' : ''}`}
                 style={{ width: 14, height: 14 }} />
          </div>
          {openSidebar.recentChats && (
            <div className="sidebar-section__items">
              <button className="sidebar-section__item" onClick={handleNewChat}>
                <img src={ICON('message-plus-circle.svg')} alt="new" />
                <span className="sidebar-section__item-text">Start new chat</span>
              </button>
              {chats.slice(0, 3).map(c => (
                <div key={c.id} className="sidebar-section__item">
                  <img src={ICON('message-circle-01.svg')} alt="chat" />
                  <span className="sidebar-section__item-text">{c.title}</span>
                  <button onClick={(e) => { e.stopPropagation(); handleArchiveChat(c.id); }}
                          style={{ fontSize: 11, color: 'var(--color-primary)', padding: '0 4px' }}>📥</button>
                  <button onClick={(e) => { e.stopPropagation(); handleDeleteChat(c.id); }}
                          style={{ fontSize: 11, color: 'var(--color-error)', padding: '0 4px' }}>✕</button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section__header" onClick={() => setOpenSidebar(s => ({ ...s, archives: !s.archives }))}>
            <span>Archives</span>
            <img src={ICON('chevron-down.svg')} alt="toggle"
                 className={`sidebar-section__chev ${!openSidebar.archives ? 'sidebar-section__chev--collapsed' : ''}`}
                 style={{ width: 14, height: 14, transform: openSidebar.archives ? 'none' : 'rotate(-90deg)' }} />
          </div>
          {openSidebar.archives && (
            <div className="sidebar-section__items">
              {archivedChats.length === 0 && <div className="sidebar-section__item-text" style={{ padding: 8 }}>No archives</div>}
              {archivedChats.map(c => (
                <div key={c.id} className="sidebar-section__item">
                  <img src={ICON('message-circle-01.svg')} alt="chat" />
                  <span className="sidebar-section__item-text">{c.title}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="sidebar-user">
          <div className="sidebar-user__avatar">
            MH
            <span className="sidebar-user__status" />
          </div>
          <div className="sidebar-user__info">
            <span className="sidebar-user__name">Matthew Hogger</span>
            <span className="sidebar-user__role">Solution Architect</span>
          </div>
        </div>
      </aside>

      <main className="app-main">
        {children}
        <footer className="app-footer">
          <span className="app-footer__text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}