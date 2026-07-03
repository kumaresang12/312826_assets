import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivesOpen, setArchivesOpen] = useState(false);
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/vector-14.svg`} alt="logo" className="header-logo-icon" />
          <div className="header-divider" />
          <div className="header-brand">
            <img src={`${BASE}/icons/group-2061.svg`} alt="brand" className="header-brand-group" />
            <div className="header-brand-text">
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
          <button className="header-action-btn"><img src={`${BASE}/icons/svg-21.svg`} alt="search" /></button>
          <button className="header-action-btn"><img src={`${BASE}/icons/svg-22.svg`} alt="settings" /></button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-23.svg`} alt="notifications" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <div className="sidebar-new-chat">
              <div className="sidebar-new-chat-avatar"><div style={{ width: 34, height: 34, background: 'linear-gradient(135deg, #64C4BC, #C09559)', borderRadius: '50%' }} /></div>
              <span className="sidebar-new-chat-text">New Chat</span>
            </div>
          </div>
          <nav className="sidebar-nav" style={{ marginTop: 0 }}>
            <div className="sidebar-nav-item" onClick={() => navigate('/dashboard')}>
              <div className={`sidebar-nav-icon ${isActive('/dashboard') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-24.svg`} alt="dashboard" />
              </div>
              <span className={`sidebar-nav-text ${isActive('/dashboard') ? 'active' : ''}`}>Dashboard</span>
            </div>
            <div className="sidebar-nav-item" onClick={() => navigate('/worklist')}>
              <div className={`sidebar-nav-icon ${isActive('/worklist') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-25.svg`} alt="worklist" />
              </div>
              <span className={`sidebar-nav-text ${isActive('/worklist') ? 'active' : ''}`}>Worklist</span>
            </div>
            <div className="sidebar-nav-item" onClick={() => navigate('/marketplace')}>
              <div className={`sidebar-nav-icon ${isActive('/marketplace') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-26.svg`} alt="marketplace" />
              </div>
              <span className={`sidebar-nav-text ${isActive('/marketplace') ? 'active' : ''}`}>Marketplace</span>
            </div>
            <div className="sidebar-nav-item" onClick={() => navigate('/projects')}>
              <div className={`sidebar-nav-icon ${isActive('/projects') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-27.svg`} alt="projects" />
              </div>
              <span className={`sidebar-nav-text ${isActive('/projects') ? 'active' : ''}`}>Projects</span>
            </div>
            <div className="sidebar-nav-item" onClick={() => navigate('/favorites')}>
              <div className={`sidebar-nav-icon ${isActive('/favorites') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-28.svg`} alt="favorites" />
              </div>
              <span className={`sidebar-nav-text ${isActive('/favorites') ? 'active' : ''}`}>Favorites</span>
            </div>
          </nav>
        </div>
        <div className="sidebar-margin">
          <div style={{ padding: '0 20px' }}>
            <div className="sidebar-section-divider" />
          </div>
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span className="sidebar-section-title">Projects</span>
              <img src={`${BASE}/icons/svg-29.svg`} alt="expand" className={`sidebar-section-chevron ${!projectsOpen ? 'collapsed' : ''}`} />
            </div>
            {projectsOpen && (
              <div className="sidebar-section-list">
                <div className="sidebar-section-item">
                  <img src={`${BASE}/icons/svg-30.svg`} alt="create" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Create Project</span>
                </div>
                <div className="sidebar-section-item">
                  <img src={`${BASE}/icons/svg-31.svg`} alt="project" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Technology Rein…</span>
                  <img src={`${BASE}/icons/svg-32.svg`} alt="expand" className="sidebar-section-item-expand" />
                </div>
                <div className="sidebar-section-item">
                  <img src={`${BASE}/icons/svg-34.svg`} alt="project" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Technology Reinve…</span>
                </div>
                <div className="sidebar-section-item">
                  <img src={`${BASE}/icons/svg-36.svg`} alt="project" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Technology Reinve…</span>
                </div>
              </div>
            )}
          </div>
          <div style={{ padding: '0 20px' }}>
            <div className="sidebar-section-divider" />
          </div>
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span className="sidebar-section-title">Recent Chats</span>
              <img src={`${BASE}/icons/svg-29.svg`} alt="expand" className={`sidebar-section-chevron ${!chatsOpen ? 'collapsed' : ''}`} />
            </div>
            {chatsOpen && (
              <div className="sidebar-section-list">
                <div className="sidebar-section-item">
                  <img src={`${BASE}/icons/svg-39.svg`} alt="new" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Start new chat</span>
                </div>
                <div className="sidebar-section-item">
                  <img src={`${BASE}/icons/svg-40.svg`} alt="chat" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Technology Reinve…</span>
                </div>
                <div className="sidebar-section-item">
                  <img src={`${BASE}/icons/svg-42.svg`} alt="chat" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Technology Reinve…</span>
                </div>
                <div className="sidebar-section-item">
                  <img src={`${BASE}/icons/svg-44.svg`} alt="chat" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Technology Reinve…</span>
                </div>
              </div>
            )}
          </div>
          <div style={{ padding: '0 20px' }}>
            <div className="sidebar-section-divider" />
          </div>
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setArchivesOpen(!archivesOpen)}>
              <span className="sidebar-section-title">Archives</span>
              <img src={`${BASE}/icons/svg-46.svg`} alt="expand" className={`sidebar-section-chevron ${!archivesOpen ? 'collapsed' : ''}`} />
            </div>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-container">
            <div className="sidebar-user-avatar">
              <div className="sidebar-user-avatar-img"><div style={{ width: '100%', height: '100%', background: '#E5E7EB', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 500, color: '#6B7280' }}>MH</div></div>
              <div className="sidebar-user-status" />
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">Matthew Hogger</span>
              <span className="sidebar-user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="main-inner">
          {children}
        </div>
        <footer className="footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
      <button className="fab-btn">
        <div style={{ width: 28, height: 28, background: 'url(/ai-chat.png) center/cover' }} />
      </button>
    </div>
  );
}