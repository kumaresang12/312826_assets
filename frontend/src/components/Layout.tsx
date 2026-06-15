import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE, get_current_user, get_chats, create_chat, get_projects } from '../api-client';
import type { UserProfileResponse, ChatResponse, ProjectResponse } from '../types';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<UserProfileResponse | null>(null);
  const [recentChats, setRecentChats] = useState<ChatResponse[]>([]);
  const [recentProjects, setRecentProjects] = useState<ProjectResponse[]>([]);
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivesOpen, setArchivesOpen] = useState(false);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const data = await get_current_user();
        setUser(data);
      } catch { /* ignore */ }
    };
    const loadChats = async () => {
      try {
        const data = await get_chats({ page_size: 3, is_archived: false });
        setRecentChats(data.items);
      } catch { /* ignore */ }
    };
    const loadProjects = async () => {
      try {
        const data = await get_projects({ page_size: 3 });
        setRecentProjects(data.items);
      } catch { /* ignore */ }
    };
    loadUser();
    loadChats();
    loadProjects();
  }, []);

  const handleNewChat = async () => {
    try {
      const chat = await create_chat({});
      setRecentChats(prev => [chat, ...prev.slice(0, 2)]);
    } catch { /* ignore */ }
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <div className="header-logo-group">
            <img src={`${BASE}/icons/group-2061-3.svg`} alt="logo" style={{ width: 24, height: 24 }} />
            <span style={{ fontFamily: 'Inclusive Sans, sans-serif', fontSize: 17, fontWeight: 400, color: '#1D163D', letterSpacing: '-0.51px' }}>
              <span style={{ fontWeight: 500 }}>RE</span>
              <span style={{ fontWeight: 300 }}>INVENTION.AI</span>
            </span>
          </div>
        </div>
        <div className="header-actions">
          <button className="header-action-btn" aria-label="Search" style={{ width: 40, height: 40, border: '1px solid #DFE7E8', borderRadius: 999, background: 'transparent' }}>
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-action-btn" aria-label="Theme" style={{ width: 40, height: 40, border: '1px solid #DFE7E8', borderRadius: 999, background: 'transparent' }}>
            <img src={`${BASE}/icons/moon-01.svg`} alt="theme" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-action-btn" aria-label="Notifications" style={{ width: 40, height: 40, border: '1px solid #DFE7E8', borderRadius: 999, background: 'transparent', position: 'relative' }}>
            <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" style={{ width: 20, height: 20 }} />
            <span style={{ position: 'absolute', top: 3, right: 3, width: 7, height: 7, background: '#46AFB8', borderRadius: '50%' }} />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <nav className="sidebar-nav" style={{ marginTop: 25, padding: '0 18px' }}>
            <button className="sidebar-nav-item" onClick={() => navigate('/ai-starters')}>
              <div className={`sidebar-nav-icon ${isActive('/ai-starters') ? 'active' : ''}`} style={{ width: 35, height: 35, borderRadius: 18, background: isActive('/ai-starters') ? 'linear-gradient(70deg, #46AFB8, #D9A439)' : 'transparent' }}>
                <img src={`${BASE}/icons/stars-01.svg`} alt="ai starters" style={{ width: 22, height: 22, filter: isActive('/ai-starters') ? 'brightness(0) invert(1)' : 'none' }} />
              </div>
              <span className={`sidebar-nav-text ${isActive('/ai-starters') ? 'active' : ''}`} style={{ fontFamily: 'Graphik, sans-serif', fontSize: 14, fontWeight: 500, color: isActive('/ai-starters') ? '#1D163D' : '#74777A', letterSpacing: '-0.42px' }}>AI Starters</span>
            </button>
            <button className="sidebar-nav-item" onClick={() => navigate('/dashboard')}>
              <div className="sidebar-nav-icon" style={{ width: 35, height: 35 }}>
                <img src={`${BASE}/icons/home-05.svg`} alt="dashboard" style={{ width: 22, height: 22 }} />
              </div>
              <span className="sidebar-nav-text" style={{ fontFamily: 'Graphik, sans-serif', fontSize: 14, fontWeight: 400, color: '#74777A', letterSpacing: '-0.42px' }}>Dashboard</span>
            </button>
            <button className="sidebar-nav-item" onClick={() => navigate('/worklist')}>
              <div className="sidebar-nav-icon" style={{ width: 35, height: 35 }}>
                <img src={`${BASE}/icons/clipboard-check.svg`} alt="worklist" style={{ width: 22, height: 22 }} />
              </div>
              <span className="sidebar-nav-text" style={{ fontFamily: 'Graphik, sans-serif', fontSize: 14, fontWeight: 400, color: '#74777A', letterSpacing: '-0.42px' }}>Worklist</span>
            </button>
            <button className="sidebar-nav-item" onClick={() => navigate('/marketplace')}>
              <div className="sidebar-nav-icon" style={{ width: 35, height: 35 }}>
                <img src={`${BASE}/icons/grid-01.svg`} alt="marketplace" style={{ width: 22, height: 22 }} />
              </div>
              <span className="sidebar-nav-text" style={{ fontFamily: 'Graphik, sans-serif', fontSize: 14, fontWeight: 400, color: '#74777A', letterSpacing: '-0.42px' }}>Marketplace</span>
            </button>
            <button className="sidebar-nav-item" onClick={() => navigate('/favorites')}>
              <div className="sidebar-nav-icon" style={{ width: 35, height: 35 }}>
                <img src={`${BASE}/icons/layers-three-02.svg`} alt="favorites" style={{ width: 22, height: 22 }} />
              </div>
              <span className="sidebar-nav-text" style={{ fontFamily: 'Graphik, sans-serif', fontSize: 14, fontWeight: 400, color: '#74777A', letterSpacing: '-0.42px' }}>Favorites</span>
            </button>
          </nav>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-middle-content">
            <div className="sidebar-divider"><div className="sidebar-divider-line" /></div>
            <div className="sidebar-section" style={{ padding: '0 24px' }}>
              <button className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
                <span className="sidebar-section-title" style={{ fontFamily: 'Graphik, sans-serif', fontSize: 12, fontWeight: 400, color: '#74777A', letterSpacing: '-0.36px' }}>Projects</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" style={{ width: 16, height: 16, transform: projectsOpen ? 'rotate(180deg)' : 'rotate(0deg)' }} />
              </button>
              {projectsOpen && (
                <div className="sidebar-section-list" style={{ marginTop: 8 }}>
                  <button className="sidebar-section-item" onClick={() => navigate('/projects')} style={{ padding: '6px 12px', borderRadius: 4 }}>
                    <div className="sidebar-section-item-content" style={{ gap: 8 }}>
                      <img src={`${BASE}/icons/folder-plus.svg`} alt="create" style={{ width: 14, height: 14 }} />
                      <span style={{ fontFamily: 'Graphik, sans-serif', fontSize: 12, fontWeight: 400, color: '#74777A', letterSpacing: '-0.36px' }}>Create Project</span>
                    </div>
                  </button>
                  {recentProjects.map(p => (
                    <button key={p.id} className="sidebar-section-item" onClick={() => navigate(`/projects/${p.id}`)} style={{ padding: '6px 12px', borderRadius: 4 }}>
                      <div className="sidebar-section-item-content" style={{ gap: 8 }}>
                        <img src={`${BASE}/icons/folder-check.svg`} alt="project" style={{ width: 14, height: 14 }} />
                        <span style={{ fontFamily: 'Graphik, sans-serif', fontSize: 12, fontWeight: 400, color: '#74777A', letterSpacing: '-0.36px' }}>{p.name.length > 22 ? p.name.slice(0, 22) + '...' : p.name}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="sidebar-divider"><div className="sidebar-divider-line" /></div>
            <div className="sidebar-section" style={{ padding: '0 24px' }}>
              <button className="sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)}>
                <span className="sidebar-section-title" style={{ fontFamily: 'Graphik, sans-serif', fontSize: 12, fontWeight: 400, color: '#74777A', letterSpacing: '-0.36px' }}>Recent Chats</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" style={{ width: 16, height: 16, transform: chatsOpen ? 'rotate(0deg)' : 'rotate(180deg)' }} />
              </button>
              {chatsOpen && (
                <div className="sidebar-section-list" style={{ marginTop: 8 }}>
                  <button className="sidebar-section-item" onClick={handleNewChat} style={{ padding: '6px 12px', borderRadius: 4 }}>
                    <div className="sidebar-section-item-content" style={{ gap: 8 }}>
                      <img src={`${BASE}/icons/message-plus-circle.svg`} alt="new" style={{ width: 14, height: 14 }} />
                      <span style={{ fontFamily: 'Graphik, sans-serif', fontSize: 12, fontWeight: 400, color: '#74777A', letterSpacing: '-0.36px' }}>Start new chat</span>
                    </div>
                  </button>
                  {recentChats.map(c => (
                    <button key={c.id} className="sidebar-section-item" style={{ padding: '6px 12px', borderRadius: 4 }}>
                      <div className="sidebar-section-item-content" style={{ gap: 8 }}>
                        <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" style={{ width: 14, height: 14 }} />
                        <span style={{ fontFamily: 'Graphik, sans-serif', fontSize: 12, fontWeight: 400, color: '#74777A', letterSpacing: '-0.36px' }}>{(c.title || 'Technology Reinvention ...').length > 22 ? (c.title || 'Technology Reinvention ...').slice(0, 22) + '...' : (c.title || 'Technology Reinvention ...')}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="sidebar-divider"><div className="sidebar-divider-line" /></div>
            <div className="sidebar-section" style={{ padding: '0 24px' }}>
              <button className="sidebar-section-header" onClick={() => setArchivesOpen(!archivesOpen)}>
                <span className="sidebar-section-title" style={{ fontFamily: 'Graphik, sans-serif', fontSize: 12, fontWeight: 400, color: '#74777A', letterSpacing: '-0.36px' }}>Archives</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" style={{ width: 16, height: 16, transform: archivesOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-bottom" style={{ padding: '0 18px 24px' }}>
          <div className="sidebar-user" style={{ gap: 13 }}>
            <div className="sidebar-user-avatar" style={{ width: 34, height: 34, position: 'relative' }}>
              <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'linear-gradient(180deg, #B7A8F9 0%, #FFD2D4 100%)' }} />
              <span style={{ position: 'absolute', top: 1, right: -4, width: 6, height: 6, background: '#46AFB8', borderRadius: '50%' }} />
            </div>
            <div className="sidebar-user-info" style={{ gap: 4 }}>
              <span style={{ fontFamily: 'Graphik, sans-serif', fontSize: 14, fontWeight: 400, color: '#1D163D', letterSpacing: '-0.42px' }}>{user?.name || 'Matthew Hogger'}</span>
              <span style={{ fontFamily: 'Graphik, sans-serif', fontSize: 12, fontWeight: 400, color: '#74777A', letterSpacing: '-0.36px' }}>{user?.role || 'Solution Architect'}</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="main-inner" style={{ padding: 0 }}>
          {children}
        </div>
        <footer className="footer" style={{ position: 'absolute', bottom: 18, right: 32 }}>
          <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, fontWeight: 400, color: '#74777A', letterSpacing: '-0.10px' }}>© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}