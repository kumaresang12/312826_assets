import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE, get_user_profile } from '../api-client';
import type { UserProfileResponse } from '../types';
interface LayoutProps {
  children: React.ReactNode;
}
const Layout: React.FC<LayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<UserProfileResponse | null>(null);
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(false);
  useEffect(() => {
    const loadUser = async () => {
      try {
        const data = await get_user_profile();
        setUser(data);
      } catch {
        setUser({
          id: '1',
          name: 'Matthew Hogger',
          role: 'Solution Architect',
          email: 'matthew@example.com',
          avatar_url: null
        });
      }
    };
    loadUser();
  }, []);
  const isActive = (path: string) => location.pathname === path;
  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: 'svg-34.svg' },
    { path: '/worklist', label: 'Worklist', icon: 'svg-35.svg' },
    { path: '/marketplace', label: 'Marketplace', icon: 'svg-36.svg' },
    { path: '/projects', label: 'Projects', icon: 'svg-37.svg' },
    { path: '/favorites', label: 'Favorites', icon: 'svg-38.svg' }
  ];
  const projectItems = [
    { label: 'Create Project', icon: 'svg-40.svg', isCreate: true },
    { label: 'Technology Rein…', icon: 'svg-41.svg', hasChevron: true },
    { label: 'Technology Reinve…', icon: 'svg-44.svg' },
    { label: 'Technology Reinve…', icon: 'svg-46.svg' }
  ];
  const chatItems = [
    { label: 'Start new chat', icon: 'svg-49.svg', isCreate: true },
    { label: 'Technology Reinve…', icon: 'svg-50.svg' },
    { label: 'Technology Reinve…', icon: 'svg-52.svg' },
    { label: 'Technology Reinve…', icon: 'svg-54.svg' }
  ];
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/vector-14.svg`} alt="Accenture" className="header-logo-icon" style={{ width: 25, height: 26 }} />
          <img src={`${BASE}/icons/vector-251.svg`} alt="" className="header-logo-divider" style={{ width: 1, height: 28 }} />
          <div className="header-logo-group">
            <img src={`${BASE}/icons/group-2061.svg`} alt="Logo" className="header-logo-orbit" style={{ width: 24, height: 24 }} />
            <div className="header-logo-text">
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
          <button className="header-action-btn" type="button">
            <img src={`${BASE}/icons/svg-31.svg`} alt="Search" />
          </button>
          <button className="header-action-btn" type="button">
            <img src={`${BASE}/icons/svg-32.svg`} alt="Settings" />
          </button>
          <button className="header-action-btn" type="button">
            <img src={`${BASE}/icons/svg-33.svg`} alt="Notifications" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-new-chat">
            <button className="sidebar-new-chat-btn" type="button">
              <div className="sidebar-new-chat-icon">
                <img src={`${BASE}/icons/svg-49.svg`} alt="" style={{ width: 34, height: 34 }} />
              </div>
              <span className="sidebar-new-chat-text">New Chat</span>
            </button>
          </div>
          <nav className="sidebar-nav">
            {navItems.map((item) => (
              <button
                key={item.path}
                className="nav-item"
                type="button"
                onClick={() => navigate(item.path)}
              >
                <div className={`nav-item-icon ${isActive(item.path) ? 'active' : ''}`}>
                  <img src={`${BASE}/icons/${item.icon}`} alt={item.label} />
                </div>
                <span className={`nav-item-text ${isActive(item.path) ? 'active' : ''}`}>
                  {item.label}
                </span>
              </button>
            ))}
          </nav>
        </div>
        <div className="sidebar-sections">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button
              className="sidebar-section-header"
              type="button"
              onClick={() => setProjectsExpanded(!projectsExpanded)}
            >
              <span className="sidebar-section-title">Projects</span>
              <img
                src={`${BASE}/icons/svg-39.svg`}
                alt=""
                className={`sidebar-section-chevron ${!projectsExpanded ? 'collapsed' : ''}`}
              />
            </button>
            {projectsExpanded && (
              <div className="sidebar-section-list">
                {projectItems.map((item, idx) => (
                  <button key={idx} className="sidebar-list-item" type="button">
                    <div className="sidebar-list-item-content">
                      <img src={`${BASE}/icons/${item.icon}`} alt="" className="sidebar-list-item-icon" />
                      <span className="sidebar-list-item-text">{item.label}</span>
                    </div>
                    {item.hasChevron && (
                      <div className="sidebar-list-item-actions">
                        <img src={`${BASE}/icons/svg-42.svg`} alt="" className="sidebar-list-item-chevron" />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button
              className="sidebar-section-header"
              type="button"
              onClick={() => setChatsExpanded(!chatsExpanded)}
            >
              <span className="sidebar-section-title">Recent Chats</span>
              <img
                src={`${BASE}/icons/svg-39.svg`}
                alt=""
                className={`sidebar-section-chevron ${!chatsExpanded ? 'collapsed' : ''}`}
              />
            </button>
            {chatsExpanded && (
              <div className="sidebar-section-list">
                {chatItems.map((item, idx) => (
                  <button key={idx} className="sidebar-list-item" type="button">
                    <div className="sidebar-list-item-content">
                      <img src={`${BASE}/icons/${item.icon}`} alt="" className="sidebar-list-item-icon" />
                      <span className="sidebar-list-item-text">{item.label}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button
              className="sidebar-section-header"
              type="button"
              onClick={() => setArchivesExpanded(!archivesExpanded)}
            >
              <span className="sidebar-section-title">Archives</span>
              <img
                src={`${BASE}/icons/svg-56.svg`}
                alt=""
                className={`sidebar-section-chevron ${!archivesExpanded ? 'collapsed' : ''}`}
              />
            </button>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-content">
            <div className="sidebar-user-avatar">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt={user.name} />
              ) : (
                <img src={`${BASE}/icons/svg-34.svg`} alt={user?.name || 'User'} />
              )}
              <span className="sidebar-user-status" />
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">{user?.name || 'Matthew Hogger'}</span>
              <span className="sidebar-user-role">{user?.role || 'Solution Architect'}</span>
            </div>
          </div>
        </div>
      </aside>
      <div className="main-wrapper">
        <main className="main-content">
          <div className="content-container">
            {children}
          </div>
        </main>
        <footer className="footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </div>
      <button className="fab-button" type="button">
        <img src={`${BASE}/icons/svg-35.svg`} alt="AI Chat" />
      </button>
    </div>
  );
};
export default Layout;