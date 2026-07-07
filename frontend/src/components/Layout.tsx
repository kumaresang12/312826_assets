import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [projectsExpanded, setProjectsExpanded] = React.useState(true);
  const [chatsExpanded, setChatsExpanded] = React.useState(true);
  const [archivesExpanded, setArchivesExpanded] = React.useState(false);

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-shell">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/vector-14.svg`} alt="Logo" className="header-logo-icon" />
          <img src={`${BASE}/icons/vector-251.svg`} alt="" className="header-logo-divider" />
          <div className="header-logo-text">
            <img src={`${BASE}/icons/group-2061.svg`} alt="" className="header-logo-group" />
            <div className="header-logo-letters">
              <img src={`${BASE}/icons/vector-13.svg`} alt="" style={{ width: 12, height: 16 }} />
              <img src={`${BASE}/icons/vector-12.svg`} alt="" style={{ width: 10, height: 16 }} />
              <img src={`${BASE}/icons/vector.svg`} alt="" style={{ width: 1, height: 16 }} />
              <img src={`${BASE}/icons/vector-10.svg`} alt="" style={{ width: 13, height: 16 }} />
              <img src={`${BASE}/icons/vector-9.svg`} alt="" style={{ width: 13, height: 16 }} />
              <img src={`${BASE}/icons/vector-8.svg`} alt="" style={{ width: 10, height: 16 }} />
              <img src={`${BASE}/icons/vector-7.svg`} alt="" style={{ width: 13, height: 16 }} />
              <img src={`${BASE}/icons/vector-6.svg`} alt="" style={{ width: 12, height: 16 }} />
              <img src={`${BASE}/icons/vector.svg`} alt="" style={{ width: 1, height: 16 }} />
              <img src={`${BASE}/icons/vector-4.svg`} alt="" style={{ width: 14, height: 17 }} />
              <img src={`${BASE}/icons/vector-3.svg`} alt="" style={{ width: 13, height: 16 }} />
              <img src={`${BASE}/icons/vector-2.svg`} alt="" style={{ width: 2, height: 2 }} />
              <img src={`${BASE}/icons/vector-1.svg`} alt="" style={{ width: 13, height: 16 }} />
              <img src={`${BASE}/icons/vector.svg`} alt="" style={{ width: 1, height: 16 }} />
            </div>
          </div>
        </div>
        <div className="header-actions">
          <div className="header-action-btn">
            <img src={`${BASE}/icons/svg-31.svg`} alt="Search" style={{ width: 20, height: 20 }} />
          </div>
          <div className="header-action-btn">
            <img src={`${BASE}/icons/svg-32.svg`} alt="Settings" style={{ width: 20, height: 20 }} />
          </div>
          <div className="header-action-btn">
            <img src={`${BASE}/icons/svg-33.svg`} alt="Notifications" style={{ width: 20, height: 20 }} />
            <span className="notification-dot"></span>
          </div>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-new-chat">
          <button className="sidebar-new-chat-btn">
            <img src={`${BASE}/icons/svg-34.svg`} alt="" className="sidebar-new-chat-icon" style={{ background: '#F3F5F7', borderRadius: '50%', padding: 7 }} />
            <span className="sidebar-new-chat-text">New Chat</span>
          </button>
        </div>
        <nav className="sidebar-nav">
          <button className="sidebar-nav-item" onClick={() => navigate('/dashboard')}>
            <div className="sidebar-nav-icon">
              <img src={`${BASE}/icons/svg-34.svg`} alt="" />
            </div>
            <span className="sidebar-nav-text">Dashboard</span>
          </button>
          <button className="sidebar-nav-item" onClick={() => navigate('/worklist')}>
            <div className={`sidebar-nav-icon ${isActive('/worklist') ? 'active' : ''}`}>
              <img src={`${BASE}/icons/svg-35.svg`} alt="" />
            </div>
            <span className={`sidebar-nav-text ${isActive('/worklist') ? 'active' : ''}`}>Worklist</span>
          </button>
          <button className="sidebar-nav-item" onClick={() => navigate('/marketplace')}>
            <div className="sidebar-nav-icon">
              <img src={`${BASE}/icons/svg-36.svg`} alt="" />
            </div>
            <span className="sidebar-nav-text">Marketplace</span>
          </button>
          <button className="sidebar-nav-item" onClick={() => navigate('/projects')}>
            <div className="sidebar-nav-icon">
              <img src={`${BASE}/icons/svg-37.svg`} alt="" />
            </div>
            <span className="sidebar-nav-text">Projects</span>
          </button>
          <button className="sidebar-nav-item" onClick={() => navigate('/favorites')}>
            <div className="sidebar-nav-icon">
              <img src={`${BASE}/icons/svg-38.svg`} alt="" />
            </div>
            <span className="sidebar-nav-text">Favorites</span>
          </button>
        </nav>
        <div className="sidebar-sections">
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span className="sidebar-section-title">Projects</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="" className={`sidebar-section-chevron ${!projectsExpanded ? 'collapsed' : ''}`} />
            </button>
            {projectsExpanded && (
              <div className="sidebar-section-items">
                <button className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-40.svg`} alt="" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Create Project</span>
                  </div>
                </button>
                <button className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-41.svg`} alt="" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Rein…</span>
                  </div>
                  <div className="sidebar-section-item-actions">
                    <img src={`${BASE}/icons/svg-42.svg`} alt="" className="sidebar-section-item-chevron" />
                  </div>
                </button>
                <button className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-44.svg`} alt="" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </button>
                <button className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-46.svg`} alt="" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span className="sidebar-section-title">Recent Chats</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="" className={`sidebar-section-chevron ${!chatsExpanded ? 'collapsed' : ''}`} />
            </button>
            {chatsExpanded && (
              <div className="sidebar-section-items">
                <button className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-49.svg`} alt="" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Start new chat</span>
                  </div>
                </button>
                <button className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-50.svg`} alt="" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </button>
                <button className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-52.svg`} alt="" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </button>
                <button className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-54.svg`} alt="" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setArchivesExpanded(!archivesExpanded)}>
              <span className="sidebar-section-title">Archives</span>
              <img src={`${BASE}/icons/svg-56.svg`} alt="" className={`sidebar-section-chevron ${!archivesExpanded ? 'collapsed' : ''}`} />
            </button>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-content">
            <div className="sidebar-user-avatar-wrap">
              <div className="sidebar-user-avatar" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}></div>
              <span className="sidebar-user-status"></span>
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
        <footer className="app-footer">
          <span className="app-footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
      <button className="fab-btn">
        <img src={`${BASE}/icons/svg-35.svg`} alt="AI Chat" />
      </button>
    </div>
  );
}