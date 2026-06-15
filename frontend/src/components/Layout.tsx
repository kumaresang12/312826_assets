import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE, get_current_user, get_projects, get_chats, create_chat } from '../api-client';
import type { UserResponse, ProjectResponse, ChatResponse } from '../types';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [chats, setChats] = useState<ChatResponse[]>([]);
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivesOpen, setArchivesOpen] = useState(false);
  useEffect(() => {
    get_current_user().then(setUser).catch(() => {});
    get_projects({ page_size: 3 }).then(r => setProjects(r.items)).catch(() => {});
    get_chats({ page_size: 3, archived: false }).then(r => setChats(r.items)).catch(() => {});
  }, []);
  const handleNewChat = async () => {
    try {
      const chat = await create_chat({});
      navigate(`/chat/${chat.id}`);
    } catch { }
  };
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/group-2061-3.svg`} alt="logo" style={{ width: 24, height: 24 }} />
          <span className="header-logo-text">
            <span className="header-logo-text-bold">RE</span>
            <span className="header-logo-text-light">INVENTION.AI</span>
          </span>
        </div>
        <div className="header-actions">
          <button className="header-action-btn">
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/moon-01.svg`} alt="theme" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-action-btn" style={{ position: 'relative' }}>
            <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" style={{ width: 20, height: 20 }} />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <div className="sidebar-nav-row">
              <div className={`sidebar-nav-icon-wrapper ${isActive('/dashboard') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/stars-01.svg`} alt="ai starters" style={{ width: 22, height: 22 }} />
              </div>
              <span className={`sidebar-nav-label ${isActive('/dashboard') ? '' : 'muted'}`}>AI Starters</span>
            </div>
            <nav className="sidebar-nav">
              <button className="sidebar-nav-item" onClick={() => navigate('/dashboard')}>
                <div className="sidebar-nav-icon">
                  <img src={`${BASE}/icons/home-05.svg`} alt="dashboard" style={{ width: 22, height: 22 }} />
                </div>
                <span className={`sidebar-nav-text ${isActive('/dashboard') ? 'active' : ''}`}>Dashboard</span>
              </button>
              <button className="sidebar-nav-item" onClick={() => navigate('/worklist')}>
                <div className="sidebar-nav-icon">
                  <img src={`${BASE}/icons/clipboard-check.svg`} alt="worklist" style={{ width: 22, height: 22 }} />
                </div>
                <span className={`sidebar-nav-text ${isActive('/worklist') ? 'active' : ''}`}>Worklist</span>
              </button>
              <button className="sidebar-nav-item" onClick={() => navigate('/marketplace')}>
                <div className="sidebar-nav-icon">
                  <img src={`${BASE}/icons/grid-01.svg`} alt="marketplace" style={{ width: 22, height: 22 }} />
                </div>
                <span className={`sidebar-nav-text ${isActive('/marketplace') ? 'active' : ''}`}>Marketplace</span>
              </button>
              <button className="sidebar-nav-item" onClick={() => navigate('/favorites')}>
                <div className="sidebar-nav-icon">
                  <img src={`${BASE}/icons/layers-three-02.svg`} alt="favorites" style={{ width: 22, height: 22 }} />
                </div>
                <span className={`sidebar-nav-text ${isActive('/favorites') ? 'active' : ''}`}>Favorites</span>
              </button>
            </nav>
          </div>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span className="sidebar-section-title">Projects</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className={`sidebar-section-chevron ${!projectsOpen ? 'collapsed' : ''}`} style={{ width: 16, height: 16 }} />
            </button>
            {projectsOpen && (
              <div className="sidebar-section-list">
                <div className="sidebar-section-item" onClick={() => navigate('/projects')}>
                  <div className="sidebar-section-item-btn">
                    <img src={`${BASE}/icons/folder-plus.svg`} alt="add" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Create Project</span>
                  </div>
                </div>
                {projects.map(p => (
                  <div key={p.id} className="sidebar-section-item" onClick={() => navigate(`/projects/${p.id}`)}>
                    <div className="sidebar-section-item-btn">
                      <img src={`${BASE}/icons/folder-check.svg`} alt="folder" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">{p.name.length > 22 ? p.name.slice(0, 22) + '...' : p.name}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span className="sidebar-section-title">Recent Chats</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className={`sidebar-section-chevron ${!chatsOpen ? 'collapsed' : ''}`} style={{ width: 16, height: 16 }} />
            </button>
            {chatsOpen && (
              <div className="sidebar-section-list">
                <div className="sidebar-section-item" onClick={handleNewChat}>
                  <div className="sidebar-section-item-btn">
                    <img src={`${BASE}/icons/message-plus-circle.svg`} alt="add" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Start new chat</span>
                  </div>
                </div>
                {chats.map(c => (
                  <div key={c.id} className="sidebar-section-item" onClick={() => navigate(`/chat/${c.id}`)}>
                    <div className="sidebar-section-item-btn">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">{c.title.length > 22 ? c.title.slice(0, 22) + '...' : c.title}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setArchivesOpen(!archivesOpen)}>
              <span className="sidebar-section-title">Archives</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className={`sidebar-section-chevron ${!archivesOpen ? 'collapsed' : ''}`} style={{ width: 16, height: 16, transform: archivesOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </button>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-user" onClick={() => navigate('/profile')} style={{ cursor: 'pointer' }}>
            <div className="sidebar-user-avatar">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt={user.name} className="sidebar-user-avatar-img" />
              ) : (
                <div className="sidebar-user-avatar-img" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 500, color: '#1D163D' }}>
                  {user?.name?.split(' ').map(n => n[0]).join('').slice(0, 2) || 'MH'}
                </div>
              )}
              <span className="sidebar-user-status" />
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">{user?.name || 'Matthew Hogger'}</span>
              <span className="sidebar-user-role">{user?.role || 'Solution Architect'}</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        {children}
        <footer className="footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}