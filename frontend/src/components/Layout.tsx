import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BASE, get_user_profile } from '../api-client';
import type { UserProfile } from '../types';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const profile = await get_user_profile();
        setUser(profile);
      } catch {
        setUser({ id: '', user_name: 'Matthew Hogger', email: '', role: 'Solution Architect', avatar_url: null });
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
            <img src={`${BASE}/icons/group-2061.svg`} alt="reinvention" style={{ width: 24, height: 24 }} />
          </div>
          <div className="header-logo-divider" />
          <div className="header-logo-text">
            <img src={`${BASE}/icons/vector-13.svg`} alt="R" style={{ width: 12, height: 16 }} />
            <img src={`${BASE}/icons/vector-12.svg`} alt="E" style={{ width: 10, height: 16 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ width: 1, height: 16 }} />
            <img src={`${BASE}/icons/vector-10.svg`} alt="N" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-9.svg`} alt="V" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-8.svg`} alt="E" style={{ width: 10, height: 16 }} />
            <img src={`${BASE}/icons/vector-7.svg`} alt="N" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-6.svg`} alt="T" style={{ width: 12, height: 16 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ width: 1, height: 16 }} />
            <img src={`${BASE}/icons/vector-4.svg`} alt="O" style={{ width: 14, height: 17 }} />
            <img src={`${BASE}/icons/vector-3.svg`} alt="N" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-2.svg`} alt="." style={{ width: 2, height: 2 }} />
            <img src={`${BASE}/icons/vector-1.svg`} alt="A" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ width: 1, height: 16 }} />
          </div>
        </div>
        <div className="header-actions">
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-31.svg`} alt="search" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-32.svg`} alt="dark mode" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-33.svg`} alt="notifications" />
            <span className="notification-dot" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-new-chat">
          <button className="sidebar-new-chat-btn">
            <div className="avatar-container">
              <img src={`${BASE}/icons/svg-49.svg`} alt="AI" style={{ width: 18, height: 18, marginTop: 9, marginLeft: 9 }} />
            </div>
            <span>New Chat</span>
          </button>
        </div>
        <nav className="sidebar-nav">
          <button className={`sidebar-nav-item ${isActive('/') ? 'active' : ''}`} onClick={() => navigate('/')}>
            <div className="icon-container">
              <img src={`${BASE}/icons/svg-34.svg`} alt="dashboard" />
            </div>
            <span>Dashboard</span>
          </button>
          <button className={`sidebar-nav-item ${isActive('/worklist') || isActive('/worklist/flat') ? 'active' : ''}`} onClick={() => navigate('/worklist')}>
            <div className="icon-container">
              <img src={`${BASE}/icons/svg-35.svg`} alt="worklist" />
            </div>
            <span>Worklist</span>
          </button>
          <button className={`sidebar-nav-item ${isActive('/marketplace') ? 'active' : ''}`} onClick={() => navigate('/marketplace')}>
            <div className="icon-container">
              <img src={`${BASE}/icons/svg-36.svg`} alt="marketplace" />
            </div>
            <span>Marketplace</span>
          </button>
          <button className={`sidebar-nav-item ${isActive('/projects') ? 'active' : ''}`} onClick={() => navigate('/projects')}>
            <div className="icon-container">
              <img src={`${BASE}/icons/svg-37.svg`} alt="projects" />
            </div>
            <span>Projects</span>
          </button>
          <button className={`sidebar-nav-item ${isActive('/favorites') ? 'active' : ''}`} onClick={() => navigate('/favorites')}>
            <div className="icon-container">
              <img src={`${BASE}/icons/svg-38.svg`} alt="favorites" />
            </div>
            <span>Favorites</span>
          </button>
        </nav>
        <div className="sidebar-sections">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span>Projects</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="toggle" className={projectsOpen ? '' : 'collapsed'} style={{ transform: projectsOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </button>
            {projectsOpen && (
              <div className="sidebar-section-list">
                <button className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-40.svg`} alt="create" />
                    <span>Create Project</span>
                  </div>
                </button>
                <button className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-41.svg`} alt="project" />
                    <span>Technology Rein…</span>
                  </div>
                  <div className="sidebar-section-item-actions">
                    <img src={`${BASE}/icons/svg-42.svg`} alt="expand" />
                  </div>
                </button>
                <button className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-44.svg`} alt="project" />
                    <span>Technology Reinve…</span>
                  </div>
                </button>
                <button className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-46.svg`} alt="project" />
                    <span>Technology Reinve…</span>
                  </div>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span>Recent Chats</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="toggle" style={{ transform: chatsOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </button>
            {chatsOpen && (
              <div className="sidebar-section-list">
                <button className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-49.svg`} alt="new chat" />
                    <span>Start new chat</span>
                  </div>
                </button>
                <button className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-50.svg`} alt="chat" />
                    <span>Technology Reinve…</span>
                  </div>
                </button>
                <button className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-52.svg`} alt="chat" />
                    <span>Technology Reinve…</span>
                  </div>
                </button>
                <button className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-54.svg`} alt="chat" />
                    <span>Technology Reinve…</span>
                  </div>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header">
              <span>Archives</span>
              <img src={`${BASE}/icons/svg-56.svg`} alt="expand" />
            </button>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-content">
            <div className="sidebar-user-avatar">
              <img src={user?.avatar_url || `${BASE}/icons/svg-34.svg`} alt="avatar" />
              <span className="status-dot" />
            </div>
            <div className="sidebar-user-info">
              <span className="name">{user?.user_name || 'Matthew Hogger'}</span>
              <span className="role">{user?.role || 'Solution Architect'}</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        {children}
      </main>
      <button className="fab-button">
        <img src={`${BASE}/icons/svg-34.svg`} alt="AI Chat" />
      </button>
    </div>
  );
}