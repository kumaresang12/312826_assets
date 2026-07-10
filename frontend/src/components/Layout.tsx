import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-shell">
      <header className="header">
        <div className="header-logo" onClick={() => navigate('/worklist')}>
          <img src={`${BASE}/icons/vector-14.svg`} alt="arrow" className="header-logo-arrow" />
          <img src={`${BASE}/icons/group-2061.svg`} alt="logo" className="header-logo-icon" />
          <img src={`${BASE}/icons/vector-251.svg`} alt="divider" className="header-logo-divider" />
          <div className="header-logo-text">
            <img src={`${BASE}/icons/vector-13.svg`} alt="R" style={{height:'16px'}} />
            <img src={`${BASE}/icons/vector-12.svg`} alt="E" style={{height:'16px'}} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{height:'16px'}} />
            <img src={`${BASE}/icons/vector-10.svg`} alt="N" style={{height:'16px'}} />
            <img src={`${BASE}/icons/vector-9.svg`} alt="V" style={{height:'16px'}} />
            <img src={`${BASE}/icons/vector-8.svg`} alt="E" style={{height:'16px'}} />
            <img src={`${BASE}/icons/vector-7.svg`} alt="N" style={{height:'16px'}} />
            <img src={`${BASE}/icons/vector-6.svg`} alt="T" style={{height:'16px'}} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{height:'16px'}} />
            <img src={`${BASE}/icons/vector-4.svg`} alt="O" style={{height:'17px'}} />
            <img src={`${BASE}/icons/vector-3.svg`} alt="N" style={{height:'16px'}} />
            <img src={`${BASE}/icons/vector-2.svg`} alt="dot" style={{height:'2px'}} />
            <img src={`${BASE}/icons/vector-1.svg`} alt="A" style={{height:'16px'}} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{height:'16px'}} />
          </div>
        </div>
        <div className="header-actions">
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-31.svg`} alt="search" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-32.svg`} alt="settings" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-33.svg`} alt="notifications" />
            <span className="notification-badge"></span>
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-new-chat">
          <button className="new-chat-btn">
            <div className="new-chat-avatar">
              <div style={{width:'34px',height:'34px',borderRadius:'50%',background:'var(--color-bg)'}}></div>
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
          <button className="nav-item" onClick={() => navigate('/worklist')}>
            <div className={`nav-item-icon ${isActive('/worklist') ? 'active' : ''}`}>
              <img src={`${BASE}/icons/svg-35.svg`} alt="worklist" style={{filter: isActive('/worklist') ? 'brightness(0) invert(1)' : 'none'}} />
            </div>
            <span className={`nav-item-text ${isActive('/worklist') ? 'active' : ''}`}>Worklist</span>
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
        <div className="sidebar-sections">
          <div className="sidebar-divider"><div className="sidebar-divider-line"></div></div>
          <div className="sidebar-section">
            <button className="section-header">
              <span className="section-header-text">Projects</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="expand" className="section-header-icon" />
            </button>
            <div className="section-list">
              <button className="section-item">
                <div className="section-item-content">
                  <img src={`${BASE}/icons/svg-40.svg`} alt="create" className="section-item-icon" />
                  <span className="section-item-text">Create Project</span>
                </div>
              </button>
              <button className="section-item">
                <div className="section-item-content">
                  <img src={`${BASE}/icons/svg-41.svg`} alt="project" className="section-item-icon" />
                  <span className="section-item-text">Technology Rein…</span>
                </div>
                <div className="section-item-actions">
                  <img src={`${BASE}/icons/svg-42.svg`} alt="expand" className="section-item-expand" />
                </div>
              </button>
              <button className="section-item">
                <div className="section-item-content">
                  <img src={`${BASE}/icons/svg-44.svg`} alt="project" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinve…</span>
                </div>
              </button>
              <button className="section-item">
                <div className="section-item-content">
                  <img src={`${BASE}/icons/svg-46.svg`} alt="project" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinve…</span>
                </div>
              </button>
            </div>
          </div>
          <div className="sidebar-divider"><div className="sidebar-divider-line"></div></div>
          <div className="sidebar-section">
            <button className="section-header">
              <span className="section-header-text">Recent Chats</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="expand" className="section-header-icon" />
            </button>
            <div className="section-list">
              <button className="section-item">
                <div className="section-item-content">
                  <img src={`${BASE}/icons/svg-49.svg`} alt="new chat" className="section-item-icon" />
                  <span className="section-item-text">Start new chat</span>
                </div>
              </button>
              <button className="section-item">
                <div className="section-item-content">
                  <img src={`${BASE}/icons/svg-50.svg`} alt="chat" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinve…</span>
                </div>
              </button>
              <button className="section-item">
                <div className="section-item-content">
                  <img src={`${BASE}/icons/svg-52.svg`} alt="chat" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinve…</span>
                </div>
              </button>
              <button className="section-item">
                <div className="section-item-content">
                  <img src={`${BASE}/icons/svg-54.svg`} alt="chat" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinve…</span>
                </div>
              </button>
            </div>
          </div>
          <div className="sidebar-divider"><div className="sidebar-divider-line"></div></div>
          <div className="sidebar-section">
            <button className="archives-btn">
              <span className="archives-btn-text">Archives</span>
              <img src={`${BASE}/icons/svg-56.svg`} alt="archives" className="archives-btn-icon" />
            </button>
          </div>
        </div>
        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="user-avatar">
              <div className="user-avatar-img">
                <div style={{width:'42px',height:'42px',background:'var(--color-bg)',borderRadius:'50%'}}></div>
              </div>
              <span className="user-avatar-status"></span>
            </div>
            <div className="user-info">
              <span className="user-name">Matthew Hogger</span>
              <span className="user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        {children}
      </main>
      <button className="fab-btn">
        <div style={{width:'28px',height:'28px',background:'rgba(255,255,255,0.3)',borderRadius:'4px'}}></div>
      </button>
    </div>
  );
};

export default Layout;