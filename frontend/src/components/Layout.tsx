import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE, get_recent_chats } from '../api-client';
import type { Chat } from '../types';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [recentChats, setRecentChats] = useState<Chat[]>([]);

  useEffect(() => {
    const loadChats = async () => {
      try {
        const data = await get_recent_chats(5);
        setRecentChats(data.chats);
      } catch {
        setRecentChats([]);
      }
    };
    loadChats();
  }, []);

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/vector-14.svg`} alt="Logo" className="header-logo-icon" />
          <img src={`${BASE}/icons/vector-251.svg`} alt="" className="header-logo-divider" />
          <div className="header-logo-group">
            <img src={`${BASE}/icons/group-2061.svg`} alt="Circle" className="header-logo-circle" />
            <div className="header-logo-reinvention">
              <img src={`${BASE}/icons/vector-13.svg`} alt="R" />
              <img src={`${BASE}/icons/vector-12.svg`} alt="E" />
              <img src={`${BASE}/icons/vector.svg`} alt="I" />
              <img src={`${BASE}/icons/vector-7.svg`} alt="N" />
              <img src={`${BASE}/icons/vector-9.svg`} alt="V" />
              <img src={`${BASE}/icons/vector-8.svg`} alt="E" />
              <img src={`${BASE}/icons/vector-7.svg`} alt="N" />
              <img src={`${BASE}/icons/vector-6.svg`} alt="T" />
              <img src={`${BASE}/icons/vector.svg`} alt="I" />
              <img src={`${BASE}/icons/vector-4.svg`} alt="O" />
              <img src={`${BASE}/icons/vector-3.svg`} alt="N" />
              <img src={`${BASE}/icons/vector-2.svg`} alt="." />
              <img src={`${BASE}/icons/vector-1.svg`} alt="A" />
              <img src={`${BASE}/icons/vector.svg`} alt="I" />
            </div>
          </div>
        </div>
        <div className="header-actions">
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-21.svg`} alt="Search" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-22.svg`} alt="Theme" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-23.svg`} alt="Notifications" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <button className="sidebar-new-chat" onClick={() => navigate('/chats')}>
              <div className="sidebar-new-chat-avatar">
                <img src={`${BASE}/icons/svg-39.svg`} alt="New" style={{ width: 22, height: 22 }} />
              </div>
              <span className="sidebar-new-chat-text">New Chat</span>
            </button>
          </div>
          <nav className="sidebar-nav">
            <button className={`sidebar-nav-item ${isActive('/dashboard') ? 'active' : ''}`} onClick={() => navigate('/dashboard')}>
              <div className={`sidebar-nav-icon ${isActive('/dashboard') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-24.svg`} alt="Dashboard" />
              </div>
              <span className="sidebar-nav-text">Dashboard</span>
            </button>
            <button className={`sidebar-nav-item ${isActive('/worklist') ? 'active' : ''}`} onClick={() => navigate('/worklist')}>
              <div className={`sidebar-nav-icon ${isActive('/worklist') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-25.svg`} alt="Worklist" />
              </div>
              <span className="sidebar-nav-text">Worklist</span>
            </button>
            <button className={`sidebar-nav-item ${isActive('/marketplace') ? 'active' : ''}`} onClick={() => navigate('/marketplace')}>
              <div className={`sidebar-nav-icon ${isActive('/marketplace') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-26.svg`} alt="Marketplace" />
              </div>
              <span className="sidebar-nav-text">Marketplace</span>
            </button>
            <button className={`sidebar-nav-item ${isActive('/projects') ? 'active' : ''}`} onClick={() => navigate('/projects')}>
              <div className={`sidebar-nav-icon ${isActive('/projects') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-27.svg`} alt="Projects" />
              </div>
              <span className="sidebar-nav-text">Projects</span>
            </button>
            <button className={`sidebar-nav-item ${isActive('/favorites') ? 'active' : ''}`} onClick={() => navigate('/favorites')}>
              <div className={`sidebar-nav-icon ${isActive('/favorites') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-28.svg`} alt="Favorites" />
              </div>
              <span className="sidebar-nav-text">Favorites</span>
            </button>
          </nav>
        </div>
        <div className="sidebar-content">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span className="sidebar-section-title">Projects</span>
              <img src={`${BASE}/icons/svg-29.svg`} alt="" className="sidebar-section-chevron" style={{ transform: projectsOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </button>
            {projectsOpen && (
              <div className="sidebar-section-list">
                <button className="sidebar-section-item" onClick={() => navigate('/projects')}>
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-30.svg`} alt="" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Create Project</span>
                  </div>
                </button>
                <button className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-31.svg`} alt="" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Rein…</span>
                  </div>
                  <div className="sidebar-section-item-actions">
                    <img src={`${BASE}/icons/svg-32.svg`} alt="" className="sidebar-section-item-chevron" />
                  </div>
                </button>
                <button className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-34.svg`} alt="" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </button>
                <button className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-36.svg`} alt="" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span className="sidebar-section-title">Recent Chats</span>
              <img src={`${BASE}/icons/svg-29.svg`} alt="" className="sidebar-section-chevron" style={{ transform: chatsOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </button>
            {chatsOpen && (
              <div className="sidebar-section-list">
                <button className="sidebar-section-item" onClick={() => navigate('/chats')}>
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-39.svg`} alt="" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Start new chat</span>
                  </div>
                </button>
                {recentChats.length > 0 ? recentChats.slice(0, 3).map(chat => (
                  <button key={chat.id} className="sidebar-section-item" onClick={() => navigate(`/chats/${chat.id}`)}>
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/svg-40.svg`} alt="" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">{chat.title.length > 18 ? chat.title.slice(0, 18) + '…' : chat.title}</span>
                    </div>
                  </button>
                )) : (
                  <>
                    <button className="sidebar-section-item">
                      <div className="sidebar-section-item-content">
                        <img src={`${BASE}/icons/svg-40.svg`} alt="" className="sidebar-section-item-icon" />
                        <span className="sidebar-section-item-text">Technology Reinve…</span>
                      </div>
                    </button>
                    <button className="sidebar-section-item">
                      <div className="sidebar-section-item-content">
                        <img src={`${BASE}/icons/svg-42.svg`} alt="" className="sidebar-section-item-icon" />
                        <span className="sidebar-section-item-text">Technology Reinve…</span>
                      </div>
                    </button>
                    <button className="sidebar-section-item">
                      <div className="sidebar-section-item-content">
                        <img src={`${BASE}/icons/svg-44.svg`} alt="" className="sidebar-section-item-icon" />
                        <span className="sidebar-section-item-text">Technology Reinve…</span>
                      </div>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => navigate('/chats?is_archived=true')}>
              <span className="sidebar-section-title">Archives</span>
              <img src={`${BASE}/icons/svg-46.svg`} alt="" className="sidebar-section-chevron" />
            </button>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-content">
            <div className="sidebar-user-avatar">
              <div style={{ width: 42, height: 42, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 16, fontWeight: 500 }}>MH</div>
              <span className="sidebar-user-status" />
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">Matthew Hogger</span>
              <span className="sidebar-user-role">Solution Architect</span>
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
      <button className="ai-chat-fab" onClick={() => navigate('/chats')}>
        <img src={`${BASE}/icons/svg-39.svg`} alt="AI Chat" style={{ filter: 'brightness(0) invert(1)' }} />
      </button>
    </div>
  );
}