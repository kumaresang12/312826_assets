import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE, create_chat } from '../api-client';

const navItems = [
  { path: '/', label: 'AI Starters', icon: 'stars-01.svg', primary: true },
  { path: '/dashboard', label: 'Dashboard', icon: 'home-05.svg' },
  { path: '/worklist', label: 'Worklist', icon: 'clipboard-check.svg' },
  { path: '/marketplace', label: 'Marketplace', icon: 'grid-01.svg' },
  { path: '/favorites', label: 'Favorites', icon: 'layers-three-02.svg' },
];

const projectItems = ['Technology Reinvention …', 'Technology Reinvention …', 'Technology Reinvention …'];
const chatItems = ['Technology Reinvention …', 'Technology Reinvention …', 'Technology Reinvention …'];

export default function Layout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [toast, setToast] = useState<string | null>(null);
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivesOpen, setArchivesOpen] = useState(false);

  const isActive = (p: string) => p === '/' ? location.pathname === '/' : location.pathname.startsWith(p);

  const handleNewChat = async () => {
    try {
      await create_chat({ title: 'New Chat' });
      setToast('New chat created');
      setTimeout(() => setToast(null), 2500);
    } catch (e) { setToast((e as Error).message); setTimeout(() => setToast(null), 2500); }
  };

  return (
    <div className="app-shell">
      <header className="header">
        <div className="header-logo" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
          <img src={`${BASE}/icons/group-2061-3.svg`} alt="logo" style={{ width: 24, height: 24 }} />
          <span className="header-logo-text">REINVENTION.AI</span>
        </div>
        <div className="header-actions">
          <button className="header-icon-btn-circ" onClick={() => setToast('Search')} aria-label="Search">
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-icon-btn-circ" onClick={() => document.body.classList.toggle('dark')} aria-label="Theme">
            <img src={`${BASE}/icons/moon-01.svg`} alt="theme" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-icon-btn-circ" onClick={() => setToast('Notifications')} aria-label="Notifications">
            <img src={`${BASE}/icons/bell-01.svg`} alt="bell" style={{ width: 20, height: 20 }} />
            <span className="badge" />
          </button>
        </div>
      </header>

      <aside className="sidebar">
        <nav className="sidebar-nav">
          {navItems.map(item => {
            const active = isActive(item.path);
            return (
              <button key={item.path} className={`sidebar-btn ${active ? 'active' : ''} ${item.primary ? 'primary' : ''}`} onClick={() => item.primary ? handleNewChat() : navigate(item.path)}>
                <span className={`iconwrap ${item.primary ? 'gradient' : ''}`}>
                  <img src={`${BASE}/icons/${item.icon}`} alt={item.label} style={{ width: 22, height: 22, filter: item.primary ? 'brightness(0) invert(1)' : 'none' }} />
                </span>
                <span className={item.primary ? 'lbl-primary' : ''}>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-scroll">
          <div className="sidebar-divider" />
          <button className="sidebar-group-title" onClick={() => setProjectsOpen(o => !o)}>
            <span>Projects</span>
            <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: 14, height: 14, transform: projectsOpen ? 'rotate(180deg)' : 'none' }} />
          </button>
          {projectsOpen && (
            <div className="sidebar-sub">
              <button className="sidebar-sub-item" onClick={() => navigate('/projects')}>
                <img src={`${BASE}/icons/folder-plus.svg`} alt="" style={{ width: 14, height: 14 }} />
                <span className="label">Create Project</span>
              </button>
              {projectItems.map((n, i) => (
                <button key={i} className="sidebar-sub-item" onClick={() => navigate('/projects')}>
                  <img src={`${BASE}/icons/folder-check.svg`} alt="" style={{ width: 14, height: 14 }} />
                  <span className="label">{n}</span>
                </button>
              ))}
            </div>
          )}

          <div className="sidebar-divider" />
          <button className="sidebar-group-title" onClick={() => setChatsOpen(o => !o)}>
            <span>Recent Chats</span>
            <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: 14, height: 14, transform: chatsOpen ? 'rotate(180deg)' : 'none' }} />
          </button>
          {chatsOpen && (
            <div className="sidebar-sub">
              <button className="sidebar-sub-item" onClick={handleNewChat}>
                <img src={`${BASE}/icons/message-plus-circle.svg`} alt="" style={{ width: 14, height: 14 }} />
                <span className="label">Start new chat</span>
              </button>
              {chatItems.map((n, i) => (
                <button key={i} className="sidebar-sub-item">
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="" style={{ width: 14, height: 14 }} />
                  <span className="label">{n}</span>
                </button>
              ))}
            </div>
          )}

          <div className="sidebar-divider" />
          <button className="sidebar-group-title" onClick={() => setArchivesOpen(o => !o)}>
            <span>Archives</span>
            <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: 14, height: 14, transform: archivesOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
          </button>
        </div>

        <div className="sidebar-user">
          <div className="sidebar-user-avatar">MH</div>
          <div>
            <div className="sidebar-user-name">Matthew Hogger</div>
            <div className="sidebar-user-role">Solution Architect</div>
          </div>
        </div>
      </aside>

      <main className="main">
        <div className="main-inner">{children}</div>
        <div className="footer">© 2026 Accenture. All rights reserved.</div>
      </main>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}