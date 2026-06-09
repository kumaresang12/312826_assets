import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { useState } from 'react';

export default function Layout() {
  const location = useLocation();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <div className="header-logo-icon" />
          <span className="header-logo-text"><span>RE</span><span>INVENTION.AI</span></span>
        </div>
        <div className="header-actions">
          <button className="header-btn" title="Search">
            <img src="/icons/search-lg.svg" alt="search" style={{ width: '20px', height: '20px' }} />
          </button>
          <button className="header-btn" title="Theme">
            <img src="/icons/moon-01.svg" alt="moon" style={{ width: '20px', height: '20px' }} />
          </button>
          <button className="header-btn" title="Notifications">
            <img src="/icons/bell-01.svg" alt="bell" style={{ width: '20px', height: '20px' }} />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <nav className="sidebar-nav">
            <NavLink to="/dashboard" className={`nav-item ${isActive('/dashboard') ? 'active' : ''}`}>
              <div className={`nav-item-icon ${isActive('/dashboard') ? 'active' : ''}`}>
                <img src="/icons/stars-01.svg" alt="stars" style={{ width: '22px', height: '22px' }} />
              </div>
              <span className="nav-item-text">AI Starters</span>
            </NavLink>
            <NavLink to="/home" className={`nav-item ${isActive('/home') ? 'active' : ''}`}>
              <div className={`nav-item-icon ${isActive('/home') ? 'active' : ''}`}>
                <img src="/icons/home-05.svg" alt="home" style={{ width: '22px', height: '22px' }} />
              </div>
              <span className="nav-item-text">Dashboard</span>
            </NavLink>
            <NavLink to="/worklist" className={`nav-item ${isActive('/worklist') ? 'active' : ''}`}>
              <div className={`nav-item-icon ${isActive('/worklist') ? 'active' : ''}`}>
                <img src="/icons/clipboard-check.svg" alt="clipboard" style={{ width: '22px', height: '22px' }} />
              </div>
              <span className="nav-item-text">Worklist</span>
            </NavLink>
            <NavLink to="/marketplace" className={`nav-item ${isActive('/marketplace') ? 'active' : ''}`}>
              <div className={`nav-item-icon ${isActive('/marketplace') ? 'active' : ''}`}>
                <img src="/icons/grid-01.svg" alt="grid" style={{ width: '22px', height: '22px' }} />
              </div>
              <span className="nav-item-text">Marketplace</span>
            </NavLink>
            <NavLink to="/favorites" className={`nav-item ${isActive('/favorites') ? 'active' : ''}`}>
              <div className={`nav-item-icon ${isActive('/favorites') ? 'active' : ''}`}>
                <img src="/icons/layers-three-02.svg" alt="layers" style={{ width: '22px', height: '22px' }} />
              </div>
              <span className="nav-item-text">Favorites</span>
            </NavLink>
          </nav>
          <div className="sidebar-section">
            <div className="sidebar-divider" />
            <button className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span className="sidebar-section-title">Projects</span>
              <img src="/icons/chevron-down.svg" alt="toggle" className="sidebar-section-toggle" style={{ transform: projectsOpen ? 'rotate(180deg)' : 'rotate(0)' }} />
            </button>
            {projectsOpen && (
              <div className="sidebar-section-list">
                <button className="sidebar-list-item">
                  <img src="/icons/folder-plus.svg" alt="folder-plus" style={{ width: '14px', height: '14px' }} />
                  <span>Create Project</span>
                </button>
                <button className="sidebar-list-item">
                  <img src="/icons/folder-check.svg" alt="folder-check" style={{ width: '14px', height: '14px' }} />
                  <span>Technology Reinvention ...</span>
                </button>
                <button className="sidebar-list-item">
                  <img src="/icons/folder-check.svg" alt="folder-check" style={{ width: '14px', height: '14px' }} />
                  <span>Technology Reinvention ...</span>
                </button>
                <button className="sidebar-list-item">
                  <img src="/icons/folder-check.svg" alt="folder-check" style={{ width: '14px', height: '14px' }} />
                  <span>Technology Reinvention ...</span>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-section">
            <div className="sidebar-divider" />
            <button className="sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span className="sidebar-section-title">Recent Chats</span>
              <img src="/icons/chevron-down.svg" alt="toggle" className="sidebar-section-toggle" style={{ transform: chatsOpen ? 'rotate(0)' : 'rotate(-90deg)' }} />
            </button>
            {chatsOpen && (
              <div className="sidebar-section-list">
                <button className="sidebar-list-item">
                  <img src="/icons/message-plus-circle.svg" alt="message-plus" style={{ width: '14px', height: '14px' }} />
                  <span>Start new chat</span>
                </button>
                <button className="sidebar-list-item">
                  <img src="/icons/message-circle-01.svg" alt="message" style={{ width: '14px', height: '14px' }} />
                  <span>Technology Reinvention ...</span>
                </button>
                <button className="sidebar-list-item">
                  <img src="/icons/message-circle-01.svg" alt="message" style={{ width: '14px', height: '14px' }} />
                  <span>Technology Reinvention ...</span>
                </button>
                <button className="sidebar-list-item">
                  <img src="/icons/message-circle-01.svg" alt="message" style={{ width: '14px', height: '14px' }} />
                  <span>Technology Reinvention ...</span>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-section">
            <div className="sidebar-divider" />
            <button className="sidebar-section-header">
              <span className="sidebar-section-title">Archives</span>
              <img src="/icons/chevron-down.svg" alt="toggle" className="sidebar-section-toggle" style={{ transform: 'rotate(-90deg)' }} />
            </button>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-content">
            <div className="sidebar-user-avatar">
              <span className="sidebar-user-status" />
            </div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">Matthew Hogger</div>
              <div className="sidebar-user-role">Solution Architect</div>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <Outlet />
        <footer className="page-footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}