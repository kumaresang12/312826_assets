import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { get_unread_notification_count } from '../api-client';

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);

  useEffect(() => {
    const loadUnread = async () => {
      try {
        const data = await get_unread_notification_count();
        setUnreadCount(data.count);
      } catch (e) {
        console.error(e);
      }
    };
    loadUnread();
  }, []);

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <div className="logo-icon-wrapper">
            <div className="logo-ring-outer" />
            <div className="logo-ring-inner" />
          </div>
          <span className="logo-text"><span className="logo-text-bold">RE</span>INVENTION.AI</span>
        </div>
        <div className="header-actions">
          <button className="header-icon-btn" onClick={() => navigate('/worklist')}>
            <img src="/icons/search-lg.svg" alt="Search" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-icon-btn">
            <img src="/icons/moon-01.svg" alt="Theme" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-icon-btn" style={{ position: 'relative' }}>
            <img src="/icons/bell-01.svg" alt="Notifications" style={{ width: 20, height: 20 }} />
            {unreadCount > 0 && <span className="notification-dot" />}
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-content">
          <div className="sidebar-nav-section">
            <NavLink to="/ai-starters" className={`nav-item ${isActive('/ai-starters') ? 'active' : ''}`}>
              <div className={`nav-icon-wrapper ${isActive('/ai-starters') ? 'active' : ''}`}>
                <img src="/icons/stars-01.svg" alt="AI Starters" style={{ width: 22, height: 22 }} />
              </div>
              <span>AI Starters</span>
            </NavLink>
            <NavLink to="/dashboard" className={`nav-item ${isActive('/dashboard') ? 'active' : ''}`}>
              <div className={`nav-icon-wrapper ${isActive('/dashboard') ? 'active' : ''}`}>
                <img src="/icons/home-05.svg" alt="Dashboard" style={{ width: 22, height: 22 }} />
              </div>
              <span>Dashboard</span>
            </NavLink>
            <NavLink to="/worklist" className={`nav-item ${isActive('/worklist') ? 'active' : ''}`}>
              <div className={`nav-icon-wrapper ${isActive('/worklist') ? 'active' : ''}`}>
                <img src="/icons/clipboard-check.svg" alt="Worklist" style={{ width: 22, height: 22 }} />
              </div>
              <span>Worklist</span>
            </NavLink>
            <NavLink to="/marketplace" className={`nav-item ${isActive('/marketplace') ? 'active' : ''}`}>
              <div className={`nav-icon-wrapper ${isActive('/marketplace') ? 'active' : ''}`}>
                <img src="/icons/grid-01.svg" alt="Marketplace" style={{ width: 22, height: 22 }} />
              </div>
              <span>Marketplace</span>
            </NavLink>
            <NavLink to="/favorites" className={`nav-item ${isActive('/favorites') ? 'active' : ''}`}>
              <div className={`nav-icon-wrapper ${isActive('/favorites') ? 'active' : ''}`}>
                <img src="/icons/layers-three-02.svg" alt="Favorites" style={{ width: 22, height: 22 }} />
              </div>
              <span>Favorites</span>
            </NavLink>
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span>Projects</span>
              <img src="/icons/chevron-down.svg" alt="" style={{ width: 16, height: 16, transform: projectsOpen ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }} />
            </div>
            {projectsOpen && (
              <div className="sidebar-list">
                <div className="sidebar-list-item" onClick={() => navigate('/projects')}>
                  <img src="/icons/folder-plus.svg" alt="" style={{ width: 14, height: 14 }} />
                  <span>Create Project</span>
                </div>
                <div className="sidebar-list-item">
                  <img src="/icons/folder-check.svg" alt="" style={{ width: 14, height: 14 }} />
                  <span>Technology Reinvention ...</span>
                </div>
                <div className="sidebar-list-item">
                  <img src="/icons/folder-check.svg" alt="" style={{ width: 14, height: 14 }} />
                  <span>Technology Reinvention ...</span>
                </div>
                <div className="sidebar-list-item">
                  <img src="/icons/folder-check.svg" alt="" style={{ width: 14, height: 14 }} />
                  <span>Technology Reinvention ...</span>
                </div>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span>Recent Chats</span>
              <img src="/icons/chevron-down.svg" alt="" style={{ width: 16, height: 16, transform: chatsOpen ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }} />
            </div>
            {chatsOpen && (
              <div className="sidebar-list">
                <div className="sidebar-list-item">
                  <img src="/icons/message-plus-circle.svg" alt="" style={{ width: 14, height: 14 }} />
                  <span>Start new chat</span>
                </div>
                <div className="sidebar-list-item">
                  <img src="/icons/message-circle-01.svg" alt="" style={{ width: 14, height: 14 }} />
                  <span>Technology Reinvention ...</span>
                </div>
                <div className="sidebar-list-item">
                  <img src="/icons/message-circle-01.svg" alt="" style={{ width: 14, height: 14 }} />
                  <span>Technology Reinvention ...</span>
                </div>
                <div className="sidebar-list-item">
                  <img src="/icons/message-circle-01.svg" alt="" style={{ width: 14, height: 14 }} />
                  <span>Technology Reinvention ...</span>
                </div>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header">
              <span>Archives</span>
              <img src="/icons/chevron-down.svg" alt="" style={{ width: 16, height: 16, transform: 'rotate(-90deg)' }} />
            </div>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar">
              <div className="avatar-gradient" />
              <span className="status-dot" />
            </div>
            <div className="user-info">
              <div className="user-name">Matthew Hogger</div>
              <div className="user-role">Solution Architect</div>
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