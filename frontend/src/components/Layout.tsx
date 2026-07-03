import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-layout">
      {/* Header */}
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/vector-14.svg`} alt="Accenture" className="header-logo-accent" />
          <img src={`${BASE}/icons/group-2061.svg`} alt="AI" className="header-logo-icon" />
          <img src={`${BASE}/icons/vector-251.svg`} alt="" className="header-logo-divider" />
          <div className="header-logo-text">
            <img src={`${BASE}/icons/vector-13.svg`} alt="R" style={{ height: '16px' }} />
            <img src={`${BASE}/icons/vector-12.svg`} alt="E" style={{ height: '16px' }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ height: '16px' }} />
            <img src={`${BASE}/icons/vector-10.svg`} alt="N" style={{ height: '16px' }} />
            <img src={`${BASE}/icons/vector-9.svg`} alt="V" style={{ height: '16px' }} />
            <img src={`${BASE}/icons/vector-8.svg`} alt="E" style={{ height: '16px' }} />
            <img src={`${BASE}/icons/vector-7.svg`} alt="N" style={{ height: '16px' }} />
            <img src={`${BASE}/icons/vector-6.svg`} alt="T" style={{ height: '16px' }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ height: '16px' }} />
            <img src={`${BASE}/icons/vector-4.svg`} alt="O" style={{ height: '17px' }} />
            <img src={`${BASE}/icons/vector-3.svg`} alt="N" style={{ height: '16px' }} />
            <img src={`${BASE}/icons/vector-2.svg`} alt="." style={{ height: '2px', marginBottom: '14px' }} />
            <img src={`${BASE}/icons/vector-1.svg`} alt="A" style={{ height: '16px' }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ height: '16px' }} />
          </div>
        </div>
        <div className="header-actions">
          <button className="header-action-btn" aria-label="Search">
            <img src={`${BASE}/icons/svg-31.svg`} alt="Search" />
          </button>
          <button className="header-action-btn" aria-label="Settings">
            <img src={`${BASE}/icons/svg-32.svg`} alt="Settings" />
          </button>
          <button className="header-action-btn notification-btn" aria-label="Notifications">
            <img src={`${BASE}/icons/svg-33.svg`} alt="Notifications" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>

      {/* Sidebar */}
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <button className="new-chat-btn">
              <div className="new-chat-avatar">
                <div style={{ width: '34px', height: '34px', background: 'linear-gradient(135deg, #59C0B7, #D6AD5C)', borderRadius: '50%' }} />
              </div>
              <span className="new-chat-text">New Chat</span>
            </button>
          </div>

          <nav className="sidebar-nav" style={{ marginTop: '0' }}>
            <button className={`nav-item ${isActive('/dashboard') ? 'active' : ''}`} onClick={() => navigate('/dashboard')}>
              <div className={`nav-icon-wrapper ${isActive('/dashboard') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-34.svg`} alt="Dashboard" />
              </div>
              <span className="nav-text">Dashboard</span>
            </button>
            <button className={`nav-item ${isActive('/worklist') ? 'active' : ''}`} onClick={() => navigate('/worklist')}>
              <div className={`nav-icon-wrapper ${isActive('/worklist') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-35.svg`} alt="Worklist" />
              </div>
              <span className="nav-text">Worklist</span>
            </button>
            <button className={`nav-item ${isActive('/marketplace') ? 'active' : ''}`} onClick={() => navigate('/marketplace')}>
              <div className="nav-icon-wrapper">
                <img src={`${BASE}/icons/svg-36.svg`} alt="Marketplace" />
              </div>
              <span className="nav-text">Marketplace</span>
            </button>
            <button className={`nav-item ${isActive('/projects') ? 'active' : ''}`} onClick={() => navigate('/projects')}>
              <div className="nav-icon-wrapper">
                <img src={`${BASE}/icons/svg-37.svg`} alt="Projects" />
              </div>
              <span className="nav-text">Projects</span>
            </button>
            <button className={`nav-item ${isActive('/favorites') ? 'active' : ''}`} onClick={() => navigate('/favorites')}>
              <div className="nav-icon-wrapper">
                <img src={`${BASE}/icons/svg-38.svg`} alt="Favorites" />
              </div>
              <span className="nav-text">Favorites</span>
            </button>
          </nav>
        </div>

        <div className="sidebar-sections">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span className="section-title">Projects</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="" className={`section-chevron ${!projectsExpanded ? 'collapsed' : ''}`} />
            </button>
            {projectsExpanded && (
              <div className="section-items">
                <button className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-40.svg`} alt="" className="section-item-icon" />
                    <span className="section-item-text">Create Project</span>
                  </div>
                </button>
                <button className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-41.svg`} alt="" className="section-item-icon" />
                    <span className="section-item-text">Technology Rein…</span>
                  </div>
                  <div className="section-item-actions">
                    <img src={`${BASE}/icons/svg-42.svg`} alt="" className="section-item-chevron" />
                  </div>
                </button>
                <button className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-44.svg`} alt="" className="section-item-icon" />
                    <span className="section-item-text">Technology Reinve…</span>
                  </div>
                </button>
                <button className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-46.svg`} alt="" className="section-item-icon" />
                    <span className="section-item-text">Technology Reinve…</span>
                  </div>
                </button>
              </div>
            )}
          </div>

          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span className="section-title">Recent Chats</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="" className={`section-chevron ${!chatsExpanded ? 'collapsed' : ''}`} />
            </button>
            {chatsExpanded && (
              <div className="section-items">
                <button className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-49.svg`} alt="" className="section-item-icon" />
                    <span className="section-item-text">Start new chat</span>
                  </div>
                </button>
                <button className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-50.svg`} alt="" className="section-item-icon" />
                    <span className="section-item-text">Technology Reinve…</span>
                  </div>
                </button>
                <button className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-52.svg`} alt="" className="section-item-icon" />
                    <span className="section-item-text">Technology Reinve…</span>
                  </div>
                </button>
                <button className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-54.svg`} alt="" className="section-item-icon" />
                    <span className="section-item-text">Technology Reinve…</span>
                  </div>
                </button>
              </div>
            )}
          </div>

          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header">
              <span className="section-title">Archives</span>
              <img src={`${BASE}/icons/svg-56.svg`} alt="" className="section-chevron" />
            </button>
          </div>
        </div>

        <div className="sidebar-user">
          <div className="user-profile">
            <div className="user-avatar-wrapper">
              <div className="user-avatar">
                <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg, #E1E6EA, #F3F5F7)' }} />
              </div>
              <span className="user-status" />
            </div>
            <div className="user-info">
              <span className="user-name">Matthew Hogger</span>
              <span className="user-title">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="main-content">
        {children}
      </main>
    </div>
  );
};

export default Layout;