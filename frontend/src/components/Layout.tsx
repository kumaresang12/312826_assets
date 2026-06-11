import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { BASE, create_chat } from '../api-client';
export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivesOpen, setArchivesOpen] = useState(false);
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  const handleNewChat = async () => {
    try {
      const chat = await create_chat({ title: 'New Chat' });
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      console.error(e);
    }
  };
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/group-2061-3.svg`} alt="logo" className="header-logo-icon" />
          <span className="header-logo-text">
            <span>RE</span><span>INVENTION.AI</span>
          </span>
        </div>
        <div className="header-actions">
          <button className="header-action-btn">
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/moon-01.svg`} alt="theme" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <NavLink to="/dashboard" className="ai-starters-btn">
            <div className="ai-starters-icon">
              <img src={`${BASE}/icons/stars-01.svg`} alt="AI Starters" style={{ width: 22, height: 22, filter: 'brightness(0) invert(1)' }} />
            </div>
            <span className="ai-starters-text">AI Starters</span>
          </NavLink>
        </div>
        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className="nav-item">
            <div className="nav-icon">
              <img src={`${BASE}/icons/home-05.svg`} alt="dashboard" />
            </div>
            <span className={`nav-text ${isActive('/dashboard') ? 'active' : ''}`}>Dashboard</span>
          </NavLink>
          <NavLink to="/worklist" className="nav-item">
            <div className="nav-icon">
              <img src={`${BASE}/icons/clipboard-check.svg`} alt="worklist" />
            </div>
            <span className={`nav-text ${isActive('/worklist') ? 'active' : ''}`}>Worklist</span>
          </NavLink>
          <NavLink to="/marketplace" className="nav-item">
            <div className="nav-icon">
              <img src={`${BASE}/icons/grid-01.svg`} alt="marketplace" />
            </div>
            <span className={`nav-text ${isActive('/marketplace') ? 'active' : ''}`}>Marketplace</span>
          </NavLink>
          <NavLink to="/favorites" className="nav-item">
            <div className="nav-icon">
              <img src={`${BASE}/icons/layers-three-02.svg`} alt="favorites" />
            </div>
            <span className={`nav-text ${isActive('/favorites') ? 'active' : ''}`}>Favorites</span>
          </NavLink>
        </nav>
        <div className="sidebar-middle">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span className="section-title">Projects</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="" className="section-chevron" style={{ transform: projectsOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </button>
            {projectsOpen && (
              <div className="section-items">
                <button className="section-item" onClick={() => navigate('/projects')}>
                  <img src={`${BASE}/icons/folder-plus.svg`} alt="" className="section-item-icon" />
                  <span className="section-item-text">Create Project</span>
                </button>
                <button className="section-item" onClick={() => navigate('/projects')}>
                  <img src={`${BASE}/icons/folder-check.svg`} alt="" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="section-item" onClick={() => navigate('/projects')}>
                  <img src={`${BASE}/icons/folder-check.svg`} alt="" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="section-item" onClick={() => navigate('/projects')}>
                  <img src={`${BASE}/icons/folder-check.svg`} alt="" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinvention ...</span>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span className="section-title">Recent Chats</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="" className="section-chevron" style={{ transform: chatsOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </button>
            {chatsOpen && (
              <div className="section-items">
                <button className="section-item" onClick={handleNewChat}>
                  <img src={`${BASE}/icons/message-plus-circle.svg`} alt="" className="section-item-icon" />
                  <span className="section-item-text">Start new chat</span>
                </button>
                <button className="section-item" onClick={() => navigate('/chats')}>
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="section-item" onClick={() => navigate('/chats')}>
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="section-item" onClick={() => navigate('/chats')}>
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="" className="section-item-icon" />
                  <span className="section-item-text">Technology Reinvention ...</span>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setArchivesOpen(!archivesOpen)}>
              <span className="section-title">Archives</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="" className="section-chevron" style={{ transform: archivesOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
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
              <span className="user-name">Matthew Hogger</span>
              <span className="user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <Outlet />
        <footer className="footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}