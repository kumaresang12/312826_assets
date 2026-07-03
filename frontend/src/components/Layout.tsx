import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivesOpen, setArchivesOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/vector-14.svg`} alt="logo" style={{ width: 25, height: 26 }} />
          <img src={`${BASE}/icons/vector-251.svg`} alt="divider" className="header-logo-divider" />
          <img src={`${BASE}/icons/group-2061.svg`} alt="icon" style={{ width: 24, height: 24 }} />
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
            <img src={`${BASE}/icons/svg-32.svg`} alt="settings" />
          </button>
          <button className="header-action-btn notification-btn">
            <img src={`${BASE}/icons/svg-33.svg`} alt="notifications" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <button className="new-chat-btn">
            <div className="nav-item-icon">
              <img src={`${BASE}/icons/svg-49.svg`} alt="new chat" style={{ width: 22, height: 22 }} />
            </div>
            <span className="new-chat-text">New Chat</span>
          </button>
        </div>
        <nav className="sidebar-nav">
          <button className="nav-item" onClick={() => navigate('/dashboard')}>
            <div className="nav-item-icon">
              <img src={`${BASE}/icons/svg-34.svg`} alt="dashboard" />
            </div>
            <span className="nav-item-text">Dashboard</span>
          </button>
          <button className={`nav-item ${isActive('/worklist') ? 'active' : ''}`} onClick={() => navigate('/worklist')}>
            <div className={`nav-item-icon ${isActive('/worklist') ? 'active' : ''}`}>
              <img src={`${BASE}/icons/svg-35.svg`} alt="worklist" />
            </div>
            <span className="nav-item-text">Worklist</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/marketplace')}>
            <div className="nav-item-icon">
              <img src={`${BASE}/icons/svg-36.svg`} alt="marketplace" />
            </div>
            <span className="nav-item-text">Marketplace</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/projects')}>
            <div className="nav-item-icon">
              <img src={`${BASE}/icons/svg-37.svg`} alt="projects" />
            </div>
            <span className="nav-item-text">Projects</span>
          </button>
          <button className="nav-item" onClick={() => navigate('/favorites')}>
            <div className="nav-item-icon">
              <img src={`${BASE}/icons/svg-38.svg`} alt="favorites" />
            </div>
            <span className="nav-item-text">Favorites</span>
          </button>
        </nav>
        <div className="sidebar-middle">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span className="section-header-text">Projects</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="toggle" className={`section-header-icon ${!projectsOpen ? 'collapsed' : ''}`} />
            </button>
            {projectsOpen && (
              <div className="section-list">
                <div className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-40.svg`} alt="create" className="section-item-icon" />
                    <span className="section-item-text">Create Project</span>
                  </div>
                </div>
                <div className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-41.svg`} alt="project" className="section-item-icon" />
                    <span className="section-item-text">Technology Rein…</span>
                  </div>
                  <div className="section-item-actions">
                    <img src={`${BASE}/icons/svg-42.svg`} alt="expand" className="section-item-expand" />
                  </div>
                </div>
                <div className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-44.svg`} alt="project" className="section-item-icon" />
                    <span className="section-item-text">Technology Reinve…</span>
                  </div>
                </div>
                <div className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-46.svg`} alt="project" className="section-item-icon" />
                    <span className="section-item-text">Technology Reinve…</span>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span className="section-header-text">Recent Chats</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="toggle" className={`section-header-icon ${!chatsOpen ? 'collapsed' : ''}`} />
            </button>
            {chatsOpen && (
              <div className="section-list">
                <div className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-49.svg`} alt="new" className="section-item-icon" />
                    <span className="section-item-text">Start new chat</span>
                  </div>
                </div>
                <div className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-50.svg`} alt="chat" className="section-item-icon" />
                    <span className="section-item-text">Technology Reinve…</span>
                  </div>
                </div>
                <div className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-52.svg`} alt="chat" className="section-item-icon" />
                    <span className="section-item-text">Technology Reinve…</span>
                  </div>
                </div>
                <div className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-54.svg`} alt="chat" className="section-item-icon" />
                    <span className="section-item-text">Technology Reinve…</span>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setArchivesOpen(!archivesOpen)}>
              <span className="section-header-text">Archives</span>
              <img src={`${BASE}/icons/svg-56.svg`} alt="toggle" className={`section-header-icon ${!archivesOpen ? 'collapsed' : ''}`} />
            </button>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar-container">
              <div className="user-avatar" />
              <span className="user-status" />
            </div>
            <div className="user-info">
              <div className="user-name">Matthew Hogger</div>
              <div className="user-role">Solution Architect</div>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        {children}
        <footer className="page-footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
      <button className="ai-chat-btn">
        <img src={`${BASE}/icons/group-2061.svg`} alt="AI Chat" />
      </button>
    </div>
  );
};

export default Layout;