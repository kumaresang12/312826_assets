import { useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { BASE } from '../api-client';
import type { UserResponse } from '../types';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivesOpen, setArchivesOpen] = useState(false);
  useEffect(() => {
    setUser({ id: '1', name: 'Matthew Hogger', email: 'matthew@example.com', role: 'Solution Architect' });
  }, []);
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/vector-14.svg`} alt="logo" className="header-logo-icon" />
          <img src={`${BASE}/icons/vector-251.svg`} alt="" className="header-logo-divider" />
          <img src={`${BASE}/icons/group-2061.svg`} alt="" className="header-logo-group" />
          <div className="header-logo-text">
            <img src={`${BASE}/icons/vector-13.svg`} alt="R" />
            <img src={`${BASE}/icons/vector-12.svg`} alt="E" />
            <img src={`${BASE}/icons/vector.svg`} alt="I" />
            <img src={`${BASE}/icons/vector-7.svg`} alt="N" />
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
        <div className="header-actions">
          <button className="header-action-btn" type="button">
            <img src={`${BASE}/icons/svg-21.svg`} alt="Search" />
          </button>
          <button className="header-action-btn" type="button">
            <img src={`${BASE}/icons/svg-22.svg`} alt="Settings" />
          </button>
          <button className="header-action-btn notification-btn" type="button">
            <img src={`${BASE}/icons/svg-23.svg`} alt="Notifications" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <button className="sidebar-new-chat" type="button">
            <div className="sidebar-new-chat-avatar">
              <img src={`${BASE}/icons/svg-24.svg`} alt="" style={{ width: 22, height: 22, margin: 7 }} />
            </div>
            <span className="sidebar-new-chat-text">New Chat</span>
          </button>
        </div>
        <nav className="sidebar-nav">
          <button className="sidebar-nav-item" onClick={() => navigate('/dashboard')} type="button">
            <span className={`sidebar-nav-icon${isActive('/dashboard') ? ' active' : ''}`}>
              <img src={`${BASE}/icons/svg-24.svg`} alt="" />
            </span>
            <span className={`sidebar-nav-text${isActive('/dashboard') ? ' active' : ''}`}>Dashboard</span>
          </button>
          <button className="sidebar-nav-item" onClick={() => navigate('/worklist')} type="button">
            <span className={`sidebar-nav-icon${isActive('/worklist') ? ' active' : ''}`}>
              <img src={`${BASE}/icons/svg-25.svg`} alt="" />
            </span>
            <span className={`sidebar-nav-text${isActive('/worklist') ? ' active' : ''}`}>Worklist</span>
          </button>
          <button className="sidebar-nav-item" onClick={() => navigate('/marketplace')} type="button">
            <span className="sidebar-nav-icon">
              <img src={`${BASE}/icons/svg-26.svg`} alt="" />
            </span>
            <span className="sidebar-nav-text">Marketplace</span>
          </button>
          <button className="sidebar-nav-item" onClick={() => navigate('/projects')} type="button">
            <span className="sidebar-nav-icon">
              <img src={`${BASE}/icons/svg-27.svg`} alt="" />
            </span>
            <span className="sidebar-nav-text">Projects</span>
          </button>
          <button className="sidebar-nav-item" onClick={() => navigate('/favorites')} type="button">
            <span className="sidebar-nav-icon">
              <img src={`${BASE}/icons/svg-28.svg`} alt="" />
            </span>
            <span className="sidebar-nav-text">Favorites</span>
          </button>
        </nav>
        <div className="sidebar-content">
          <div className="sidebar-content-inner">
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)} type="button">
                <span className="sidebar-section-title">Projects</span>
                <img src={`${BASE}/icons/svg-29.svg`} alt="" className={`sidebar-section-chevron${!projectsOpen ? ' collapsed' : ''}`} />
              </button>
              {projectsOpen && (
                <div className="sidebar-section-list">
                  <button className="sidebar-list-item" type="button">
                    <img src={`${BASE}/icons/svg-30.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Create Project</span>
                  </button>
                  <button className="sidebar-list-item" type="button">
                    <img src={`${BASE}/icons/svg-31.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Rein…</span>
                    <div className="sidebar-list-item-actions">
                      <img src={`${BASE}/icons/svg-32.svg`} alt="" className="sidebar-list-item-chevron" />
                    </div>
                  </button>
                  <button className="sidebar-list-item" type="button">
                    <img src={`${BASE}/icons/svg-34.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinve…</span>
                  </button>
                  <button className="sidebar-list-item" type="button">
                    <img src={`${BASE}/icons/svg-36.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinve…</span>
                  </button>
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)} type="button">
                <span className="sidebar-section-title">Recent Chats</span>
                <img src={`${BASE}/icons/svg-29.svg`} alt="" className={`sidebar-section-chevron${!chatsOpen ? ' collapsed' : ''}`} />
              </button>
              {chatsOpen && (
                <div className="sidebar-section-list">
                  <button className="sidebar-list-item" type="button">
                    <img src={`${BASE}/icons/svg-39.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Start new chat</span>
                  </button>
                  <button className="sidebar-list-item" type="button">
                    <img src={`${BASE}/icons/svg-40.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinve…</span>
                  </button>
                  <button className="sidebar-list-item" type="button">
                    <img src={`${BASE}/icons/svg-42.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinve…</span>
                  </button>
                  <button className="sidebar-list-item" type="button">
                    <img src={`${BASE}/icons/svg-44.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinve…</span>
                  </button>
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setArchivesOpen(!archivesOpen)} type="button">
                <span className="sidebar-section-title">Archives</span>
                <img src={`${BASE}/icons/svg-46.svg`} alt="" className={`sidebar-section-chevron${!archivesOpen ? ' collapsed' : ''}`} />
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">
              <img src={`${BASE}/icons/svg-24.svg`} alt="" />
              <span className="sidebar-user-status" />
            </div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{user?.name || 'Matthew Hogger'}</div>
              <div className="sidebar-user-role">{user?.role || 'Solution Architect'}</div>
            </div>
          </div>
        </div>
      </aside>
      <div className="main-wrapper">
        <main className="main-content">{children}</main>
        <footer className="main-footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </div>
      <button className="fab-chat" type="button">
        <img src={`${BASE}/icons/svg-25.svg`} alt="AI Chat" style={{ filter: 'brightness(0) invert(1)' }} />
      </button>
    </div>
  );
}