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
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <img src={`${BASE}/icons/svg-31.svg`} alt="menu" style={{ width: 20, height: 20, cursor: 'pointer' }} />
        </div>
        <nav className="sidebar-nav">
          <div className={`nav-item ${isActive('/dashboard') ? 'active' : ''}`} onClick={() => navigate('/dashboard')}>
            <img src={`${BASE}/icons/svg-32.svg`} alt="chat" className="nav-item-icon" />
            <span>New Chat</span>
          </div>
          <div className={`nav-item ${isActive('/dashboard') ? 'active' : ''}`} onClick={() => navigate('/dashboard')}>
            <img src={`${BASE}/icons/svg-33.svg`} alt="dashboard" className="nav-item-icon" />
            <span>Dashboard</span>
          </div>
          <div className={`nav-item ${isActive('/worklist') ? 'active' : ''}`} onClick={() => navigate('/worklist')}>
            <img src={`${BASE}/icons/svg-34.svg`} alt="worklist" className="nav-item-icon" />
            <span>Worklist</span>
          </div>
          <div className={`nav-item ${isActive('/marketplace') ? 'active' : ''}`} onClick={() => navigate('/marketplace')}>
            <img src={`${BASE}/icons/svg-35.svg`} alt="marketplace" className="nav-item-icon" />
            <span>Marketplace</span>
          </div>
          <div className={`nav-item ${isActive('/projects') ? 'active' : ''}`} onClick={() => navigate('/projects')}>
            <img src={`${BASE}/icons/svg-36.svg`} alt="projects" className="nav-item-icon" />
            <span>Projects</span>
          </div>
          <div className={`nav-item ${isActive('/favorites') ? 'active' : ''}`} onClick={() => navigate('/favorites')}>
            <img src={`${BASE}/icons/svg-37.svg`} alt="favorites" className="nav-item-icon" />
            <span>Favorites</span>
          </div>
          <div className="nav-section">
            <div className="nav-section-header expanded">
              <span>Projects</span>
              <img src={`${BASE}/icons/svg-38.svg`} alt="expand" />
            </div>
            <div className="nav-sub-item">
              <img src={`${BASE}/icons/svg-39.svg`} alt="add" />
              <span>Create Project</span>
            </div>
            <div className="nav-sub-item">
              <img src={`${BASE}/icons/svg-40.svg`} alt="project" />
              <span>Technology Rein...</span>
            </div>
            <div className="nav-sub-item">
              <img src={`${BASE}/icons/svg-40.svg`} alt="project" />
              <span>Technology Reinve...</span>
            </div>
            <div className="nav-sub-item">
              <img src={`${BASE}/icons/svg-40.svg`} alt="project" />
              <span>Technology Reinve...</span>
            </div>
          </div>
          <div className="nav-section">
            <div className="nav-section-header expanded">
              <span>Recent Chats</span>
              <img src={`${BASE}/icons/svg-38.svg`} alt="expand" />
            </div>
            <div className="nav-sub-item">
              <img src={`${BASE}/icons/svg-41.svg`} alt="chat" />
              <span>Start new chat</span>
            </div>
            <div className="nav-sub-item">
              <img src={`${BASE}/icons/svg-40.svg`} alt="chat" />
              <span>Technology Reinve...</span>
            </div>
            <div className="nav-sub-item">
              <img src={`${BASE}/icons/svg-40.svg`} alt="chat" />
              <span>Technology Reinve...</span>
            </div>
            <div className="nav-sub-item">
              <img src={`${BASE}/icons/svg-40.svg`} alt="chat" />
              <span>Technology Reinve...</span>
            </div>
          </div>
          <div className="nav-section">
            <div className="nav-section-header">
              <span>Archives</span>
              <img src={`${BASE}/icons/svg-42.svg`} alt="expand" />
            </div>
          </div>
        </nav>
        <div className="sidebar-user">
          <div className="user-avatar">
            <img src={`${BASE}/icons/svg-44.svg`} alt="avatar" />
          </div>
          <div className="user-info">
            <div className="user-name">Matthew Hogger</div>
            <div className="user-title">Solution Architect</div>
          </div>
        </div>
      </aside>
      <div className="main-wrapper">
        <header className="header">
          <div className="header-logo">
            <img src={`${BASE}/icons/vector.svg`} alt="logo" style={{ width: 24, height: 28 }} />
            <img src={`${BASE}/icons/group-2061.svg`} alt="reinvention.ai" style={{ height: 20 }} />
          </div>
          <div className="header-actions">
            <button className="header-action-btn">
              <img src={`${BASE}/icons/svg-46.svg`} alt="search" />
            </button>
            <button className="header-action-btn">
              <img src={`${BASE}/icons/svg-49.svg`} alt="theme" />
            </button>
            <button className="header-action-btn">
              <img src={`${BASE}/icons/svg-50.svg`} alt="notifications" />
            </button>
          </div>
        </header>
        <main className="main-content">
          {children}
        </main>
        <footer className="footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </div>
    </div>
  );
};
export default Layout;