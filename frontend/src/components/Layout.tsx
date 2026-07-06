import React, { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { BASE, get_current_user } from '../api-client';
import type { UserResponse } from '../types';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivesOpen, setArchivesOpen] = useState(false);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const data = await get_current_user();
        setUser(data);
      } catch {
        setUser({ id: '', user_name: 'Matthew Hogger', role: 'Solution Architect', email: '' });
      }
    };
    loadUser();
  }, []);

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <div className="header-logo-icon">
            <img src={`${BASE}/icons/vector-14.svg`} alt="logo" style={{ width: 25, height: 26 }} />
            <img src={`${BASE}/icons/vector-251.svg`} alt="divider" style={{ width: 1, height: 28, opacity: 0.7, marginLeft: 8, marginRight: 8 }} />
            <img src={`${BASE}/icons/group-2061.svg`} alt="reinvention" style={{ width: 24, height: 24 }} />
            <span style={{ marginLeft: 8, display: 'flex', alignItems: 'center', gap: 2 }}>
              <img src={`${BASE}/icons/vector-13.svg`} alt="r" style={{ width: 12, height: 16 }} />
              <img src={`${BASE}/icons/vector-12.svg`} alt="e" style={{ width: 10, height: 16 }} />
              <img src={`${BASE}/icons/vector.svg`} alt="i" style={{ width: 1, height: 16 }} />
              <img src={`${BASE}/icons/vector-10.svg`} alt="n" style={{ width: 13, height: 16 }} />
              <img src={`${BASE}/icons/vector-9.svg`} alt="v" style={{ width: 13, height: 16 }} />
              <img src={`${BASE}/icons/vector-8.svg`} alt="e" style={{ width: 10, height: 16 }} />
              <img src={`${BASE}/icons/vector-7.svg`} alt="n" style={{ width: 13, height: 16 }} />
              <img src={`${BASE}/icons/vector-6.svg`} alt="t" style={{ width: 12, height: 16 }} />
              <img src={`${BASE}/icons/vector.svg`} alt="i" style={{ width: 1, height: 16 }} />
              <img src={`${BASE}/icons/vector-4.svg`} alt="o" style={{ width: 14, height: 17 }} />
              <img src={`${BASE}/icons/vector-3.svg`} alt="n" style={{ width: 13, height: 16 }} />
              <img src={`${BASE}/icons/vector-2.svg`} alt="dot" style={{ width: 2, height: 2 }} />
              <img src={`${BASE}/icons/vector-1.svg`} alt="a" style={{ width: 13, height: 16 }} />
              <img src={`${BASE}/icons/vector.svg`} alt="i" style={{ width: 1, height: 16 }} />
            </span>
          </div>
        </div>
        <div className="header-actions">
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-31.svg`} alt="search" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-32.svg`} alt="settings" />
          </button>
          <button className="header-action-btn notification-badge">
            <img src={`${BASE}/icons/svg-33.svg`} alt="notifications" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <button className="sidebar-new-chat">
            <div className="sidebar-new-chat-icon">
              <img src={`${BASE}/icons/svg-34.svg`} alt="new chat" style={{ width: 22, height: 22 }} />
            </div>
            <span className="sidebar-new-chat-text">New Chat</span>
          </button>
        </div>
        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={`sidebar-nav-item ${isActive('/dashboard') ? 'active' : ''}`}>
            <div className="sidebar-nav-icon-wrapper">
              <img src={`${BASE}/icons/svg-34.svg`} alt="dashboard" />
            </div>
            <span className="sidebar-nav-text">Dashboard</span>
          </NavLink>
          <NavLink to="/worklist" className={`sidebar-nav-item ${isActive('/worklist') ? 'active' : ''}`}>
            <div className="sidebar-nav-icon-wrapper">
              <img src={`${BASE}/icons/svg-35.svg`} alt="worklist" />
            </div>
            <span className="sidebar-nav-text">Worklist</span>
          </NavLink>
          <NavLink to="/marketplace" className={`sidebar-nav-item ${isActive('/marketplace') ? 'active' : ''}`}>
            <div className="sidebar-nav-icon-wrapper">
              <img src={`${BASE}/icons/svg-36.svg`} alt="marketplace" />
            </div>
            <span className="sidebar-nav-text">Marketplace</span>
          </NavLink>
          <NavLink to="/projects" className={`sidebar-nav-item ${isActive('/projects') ? 'active' : ''}`}>
            <div className="sidebar-nav-icon-wrapper">
              <img src={`${BASE}/icons/svg-37.svg`} alt="projects" />
            </div>
            <span className="sidebar-nav-text">Projects</span>
          </NavLink>
          <NavLink to="/favorites" className={`sidebar-nav-item ${isActive('/favorites') ? 'active' : ''}`}>
            <div className="sidebar-nav-icon-wrapper">
              <img src={`${BASE}/icons/svg-38.svg`} alt="favorites" />
            </div>
            <span className="sidebar-nav-text">Favorites</span>
          </NavLink>
        </nav>
        <div className="sidebar-sections">
          <div className="sidebar-sections-inner">
            <div className="sidebar-divider"><div className="sidebar-divider-line" /></div>
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
                <span className="sidebar-section-title">Projects</span>
                <img src={`${BASE}/icons/svg-39.svg`} alt="expand" className={`sidebar-section-chevron ${!projectsOpen ? 'collapsed' : ''}`} />
              </button>
              {projectsOpen && (
                <div className="sidebar-section-list">
                  <button className="sidebar-section-item">
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/svg-40.svg`} alt="create" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Create Project</span>
                    </div>
                  </button>
                  <button className="sidebar-section-item">
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/svg-41.svg`} alt="project" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Technology Rein…</span>
                    </div>
                    <div className="sidebar-section-item-actions">
                      <img src={`${BASE}/icons/svg-42.svg`} alt="expand" className="sidebar-section-item-chevron" />
                    </div>
                  </button>
                  <button className="sidebar-section-item">
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/svg-44.svg`} alt="project" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Technology Reinve…</span>
                    </div>
                  </button>
                  <button className="sidebar-section-item">
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/svg-46.svg`} alt="project" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Technology Reinve…</span>
                    </div>
                  </button>
                </div>
              )}
            </div>
            <div className="sidebar-divider"><div className="sidebar-divider-line" /></div>
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)}>
                <span className="sidebar-section-title">Recent Chats</span>
                <img src={`${BASE}/icons/svg-39.svg`} alt="expand" className={`sidebar-section-chevron ${!chatsOpen ? 'collapsed' : ''}`} />
              </button>
              {chatsOpen && (
                <div className="sidebar-section-list">
                  <button className="sidebar-section-item">
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/svg-49.svg`} alt="new chat" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Start new chat</span>
                    </div>
                  </button>
                  <button className="sidebar-section-item">
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/svg-50.svg`} alt="chat" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Technology Reinve…</span>
                    </div>
                  </button>
                  <button className="sidebar-section-item">
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/svg-52.svg`} alt="chat" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Technology Reinve…</span>
                    </div>
                  </button>
                  <button className="sidebar-section-item">
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/svg-54.svg`} alt="chat" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Technology Reinve…</span>
                    </div>
                  </button>
                </div>
              )}
            </div>
            <div className="sidebar-divider"><div className="sidebar-divider-line" /></div>
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setArchivesOpen(!archivesOpen)}>
                <span className="sidebar-section-title">Archives</span>
                <img src={`${BASE}/icons/svg-56.svg`} alt="expand" className={`sidebar-section-chevron ${!archivesOpen ? 'collapsed' : ''}`} />
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-content">
            <div className="sidebar-user-avatar">
              <img src={`${BASE}/icons/svg-34.svg`} alt="avatar" style={{ background: '#F3F5F7' }} />
              <div className="sidebar-user-avatar-badge" />
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">{user?.user_name || 'Matthew Hogger'}</span>
              <span className="sidebar-user-role">{user?.role || 'Solution Architect'}</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="main-inner">
          {children}
        </div>
      </main>
      <button className="ai-chat-btn">
        <img src={`${BASE}/icons/svg-34.svg`} alt="AI Chat" />
      </button>
    </div>
  );
}