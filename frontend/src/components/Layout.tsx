import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const isActive = (path: string) => location.pathname === path;
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <div className="header-logo-icon">
            <img src={`${BASE}/icons/vector-14.svg`} alt="Accenture" className="header-logo-accenture" />
          </div>
          <div className="header-logo-divider" />
          <div className="header-logo-group">
            <img src={`${BASE}/icons/group-2061.svg`} alt="Logo" className="header-logo-circle" />
            <div className="header-logo-text">
              <img src={`${BASE}/icons/vector-13.svg`} alt="R" />
              <img src={`${BASE}/icons/vector-12.svg`} alt="E" />
              <img src={`${BASE}/icons/vector.svg`} alt="I" />
              <img src={`${BASE}/icons/vector-10.svg`} alt="N" />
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
          <div className="header-action-btn"><img src={`${BASE}/icons/svg-31.svg`} alt="Search" /></div>
          <div className="header-action-btn"><img src={`${BASE}/icons/svg-32.svg`} alt="Theme" /></div>
          <div className="header-action-btn">
            <img src={`${BASE}/icons/svg-33.svg`} alt="Notifications" />
            <span className="header-notification-badge" />
          </div>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <div className="sidebar-new-chat">
              <div className="sidebar-new-chat-avatar"><img src={`${BASE}/icons/svg-97.svg`} alt="New" /></div>
              <span className="sidebar-new-chat-text">New Chat</span>
            </div>
          </div>
          <nav className="sidebar-nav">
            <div className="sidebar-nav-item" onClick={() => navigate('/dashboard')}>
              <div className={`sidebar-nav-icon ${isActive('/dashboard') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-34.svg`} alt="Dashboard" />
              </div>
              <span className={`sidebar-nav-text ${isActive('/dashboard') ? 'active' : ''}`}>Dashboard</span>
            </div>
            <div className="sidebar-nav-item" onClick={() => navigate('/worklist')}>
              <div className={`sidebar-nav-icon ${isActive('/worklist') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-35.svg`} alt="Worklist" />
              </div>
              <span className={`sidebar-nav-text ${isActive('/worklist') ? 'active' : ''}`}>Worklist</span>
            </div>
            <div className="sidebar-nav-item">
              <div className="sidebar-nav-icon"><img src={`${BASE}/icons/svg-36.svg`} alt="Marketplace" /></div>
              <span className="sidebar-nav-text">Marketplace</span>
            </div>
            <div className="sidebar-nav-item">
              <div className="sidebar-nav-icon"><img src={`${BASE}/icons/svg-37.svg`} alt="Projects" /></div>
              <span className="sidebar-nav-text">Projects</span>
            </div>
            <div className="sidebar-nav-item">
              <div className="sidebar-nav-icon"><img src={`${BASE}/icons/svg-38.svg`} alt="Favorites" /></div>
              <span className="sidebar-nav-text">Favorites</span>
            </div>
          </nav>
          <div className="sidebar-section">
            <div className="sidebar-divider" />
            <div className="sidebar-section-header">
              <span className="sidebar-section-title">Projects</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="Expand" className="sidebar-section-chevron" />
            </div>
            <div className="sidebar-project-item">
              <img src={`${BASE}/icons/svg-40.svg`} alt="Create" />
              <span className="sidebar-project-text">Create Project</span>
            </div>
            <div className="sidebar-project-item">
              <img src={`${BASE}/icons/svg-41.svg`} alt="Project" />
              <span className="sidebar-project-text">Technology Rein…</span>
              <img src={`${BASE}/icons/svg-42.svg`} alt="Chevron" style={{ width: 14, height: 14 }} />
            </div>
            <div className="sidebar-project-item">
              <img src={`${BASE}/icons/svg-44.svg`} alt="Project" />
              <span className="sidebar-project-text">Technology Reinve…</span>
            </div>
            <div className="sidebar-project-item">
              <img src={`${BASE}/icons/svg-46.svg`} alt="Project" />
              <span className="sidebar-project-text">Technology Reinve…</span>
            </div>
          </div>
          <div className="sidebar-section">
            <div className="sidebar-divider" />
            <div className="sidebar-section-header">
              <span className="sidebar-section-title">Recent Chats</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="Expand" className="sidebar-section-chevron" />
            </div>
            <div className="sidebar-project-item">
              <img src={`${BASE}/icons/svg-49.svg`} alt="New" />
              <span className="sidebar-project-text">Start new chat</span>
            </div>
            <div className="sidebar-project-item">
              <img src={`${BASE}/icons/svg-50.svg`} alt="Chat" />
              <span className="sidebar-project-text">Technology Reinve…</span>
            </div>
            <div className="sidebar-project-item">
              <img src={`${BASE}/icons/svg-52.svg`} alt="Chat" />
              <span className="sidebar-project-text">Technology Reinve…</span>
            </div>
            <div className="sidebar-project-item">
              <img src={`${BASE}/icons/svg-54.svg`} alt="Chat" />
              <span className="sidebar-project-text">Technology Reinve…</span>
            </div>
          </div>
          <div className="sidebar-section">
            <div className="sidebar-divider" />
            <div className="sidebar-section-header">
              <span className="sidebar-section-title">Archives</span>
              <img src={`${BASE}/icons/svg-56.svg`} alt="Expand" className="sidebar-section-chevron" />
            </div>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="sidebar-avatar-wrap">
              <div className="sidebar-avatar"><div style={{ width: 42, height: 42, background: '#ccc', borderRadius: '50%' }} /></div>
              <span className="sidebar-avatar-status" />
            </div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">Matthew Hogger</div>
              <div className="sidebar-user-role">Solution Architect</div>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="main-inner">{children}</div>
        <footer className="footer">
          <span className="footer-copyright">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
      <div className="ai-chat-btn">
        <img src={`${BASE}/icons/svg-97.svg`} alt="AI Chat" style={{ filter: 'brightness(0) invert(1)' }} />
      </div>
    </div>
  );
}