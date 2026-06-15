import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';
export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/group-2061-3.svg`} alt="logo" className="header-logo-icon" />
          <span className="header-logo-text"><span className="header-logo-text-bold">RE</span><span className="header-logo-text-light">INVENTION.AI</span></span>
        </div>
        <div className="header-actions">
          <button className="header-action-btn"><img src={`${BASE}/icons/search-lg.svg`} alt="search" style={{ width: 20, height: 20 }} /></button>
          <button className="header-action-btn"><img src={`${BASE}/icons/moon-01.svg`} alt="theme" style={{ width: 20, height: 20 }} /></button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" style={{ width: 20, height: 20 }} />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <nav className="sidebar-nav">
              <button className={`sidebar-nav-item${isActive('/ai-starters') ? ' active' : ''}`} onClick={() => navigate('/ai-starters')}>
                <div className="sidebar-nav-icon"><img src={`${BASE}/icons/stars-01.svg`} alt="ai-starters" style={{ width: 22, height: 22 }} /></div>
                <span className="sidebar-nav-text">AI Starters</span>
              </button>
              <button className={`sidebar-nav-item${isActive('/dashboard') ? ' active' : ''}`} onClick={() => navigate('/dashboard')}>
                <div className="sidebar-nav-icon"><img src={`${BASE}/icons/home-05.svg`} alt="dashboard" style={{ width: 22, height: 22 }} /></div>
                <span className="sidebar-nav-text">Dashboard</span>
              </button>
              <button className={`sidebar-nav-item${isActive('/worklist') ? ' active' : ''}`} onClick={() => navigate('/worklist')}>
                <div className="sidebar-nav-icon"><img src={`${BASE}/icons/clipboard-check.svg`} alt="worklist" style={{ width: 22, height: 22 }} /></div>
                <span className="sidebar-nav-text">Worklist</span>
              </button>
              <button className={`sidebar-nav-item${isActive('/marketplace') ? ' active' : ''}`} onClick={() => navigate('/marketplace')}>
                <div className="sidebar-nav-icon"><img src={`${BASE}/icons/grid-01.svg`} alt="marketplace" style={{ width: 22, height: 22 }} /></div>
                <span className="sidebar-nav-text">Marketplace</span>
              </button>
              <button className={`sidebar-nav-item${isActive('/favorites') ? ' active' : ''}`} onClick={() => navigate('/favorites')}>
                <div className="sidebar-nav-icon"><img src={`${BASE}/icons/layers-three-02.svg`} alt="favorites" style={{ width: 22, height: 22 }} /></div>
                <span className="sidebar-nav-text">Favorites</span>
              </button>
            </nav>
          </div>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-section">
            <div className="sidebar-divider" />
            <button className="sidebar-section-header">
              <span className="sidebar-section-title">Projects</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" className="sidebar-section-arrow" style={{ width: 16, height: 16 }} />
            </button>
            <div className="sidebar-project-list">
              <button className="sidebar-project-item" onClick={() => navigate('/projects')}>
                <img src={`${BASE}/icons/folder-plus.svg`} alt="add" className="sidebar-project-item-icon" />
                <span className="sidebar-project-item-text">Create Project</span>
              </button>
              <button className="sidebar-project-item">
                <img src={`${BASE}/icons/folder-check.svg`} alt="folder" className="sidebar-project-item-icon" />
                <span className="sidebar-project-item-text">Technology Reinvention ...</span>
              </button>
              <button className="sidebar-project-item">
                <img src={`${BASE}/icons/folder-check.svg`} alt="folder" className="sidebar-project-item-icon" />
                <span className="sidebar-project-item-text">Technology Reinvention ...</span>
              </button>
              <button className="sidebar-project-item">
                <img src={`${BASE}/icons/folder-check.svg`} alt="folder" className="sidebar-project-item-icon" />
                <span className="sidebar-project-item-text">Technology Reinvention ...</span>
              </button>
            </div>
          </div>
          <div className="sidebar-section">
            <div className="sidebar-divider" />
            <button className="sidebar-section-header">
              <span className="sidebar-section-title">Recent Chats</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" className="sidebar-section-arrow" style={{ width: 16, height: 16, transform: 'rotate(180deg)' }} />
            </button>
            <div className="sidebar-project-list">
              <button className="sidebar-project-item" onClick={() => navigate('/chats/new')}>
                <img src={`${BASE}/icons/message-plus-circle.svg`} alt="add" className="sidebar-project-item-icon" />
                <span className="sidebar-project-item-text">Start new chat</span>
              </button>
              <button className="sidebar-project-item">
                <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" className="sidebar-project-item-icon" />
                <span className="sidebar-project-item-text">Technology Reinvention ...</span>
              </button>
              <button className="sidebar-project-item">
                <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" className="sidebar-project-item-icon" />
                <span className="sidebar-project-item-text">Technology Reinvention ...</span>
              </button>
              <button className="sidebar-project-item">
                <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" className="sidebar-project-item-icon" />
                <span className="sidebar-project-item-text">Technology Reinvention ...</span>
              </button>
            </div>
          </div>
          <div className="sidebar-section">
            <div className="sidebar-divider" />
            <button className="sidebar-section-header">
              <span className="sidebar-section-title">Archives</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" className="sidebar-section-arrow" style={{ width: 16, height: 16, transform: 'rotate(-90deg)' }} />
            </button>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">
              <div className="sidebar-user-avatar-img" />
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
          <Outlet />
        </div>
        <footer className="footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}