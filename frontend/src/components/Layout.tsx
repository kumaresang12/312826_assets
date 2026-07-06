import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BASE, get_current_user } from '../api-client';
import type { UserResponse } from '../types';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(false);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const data = await get_current_user();
        setUser(data);
      } catch {
        setUser({ id: '', user_name: 'Matthew Hogger', role: 'Solution Architect', email: '' });
      }
    };
    loadUser();
  }, []);

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/vector-14.svg`} alt="Logo" className="header-logo-icon" />
          <img src={`${BASE}/icons/vector-251.svg`} alt="" className="header-logo-divider" />
          <img src={`${BASE}/icons/group-2061.svg`} alt="" className="header-logo-group" />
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
        <div className="header-actions">
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-31.svg`} alt="Search" />
          </button>
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-32.svg`} alt="Settings" />
          </button>
          <button className="header-action-btn header-notification-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-33.svg`} alt="Notifications" />
            <span className="notification-dot"></span>
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <button className="sidebar-new-chat" onClick={() => {}}>
              <div className="sidebar-new-chat-icon">
                <img src={`${BASE}/icons/svg-579.svg`} alt="" style={{ width: 18, height: 18 }} />
              </div>
              <span className="sidebar-new-chat-text">New Chat</span>
            </button>
          </div>
          <nav className="sidebar-nav">
            <button className={`sidebar-nav-item${isActive('/dashboard') ? ' active' : ''}`} onClick={() => navigate('/dashboard')}>
              <div className={`sidebar-nav-icon${isActive('/dashboard') ? ' active' : ''}`}>
                <img src={`${BASE}/icons/svg-34.svg`} alt="" />
              </div>
              <span className="sidebar-nav-text">Dashboard</span>
            </button>
            <button className={`sidebar-nav-item${isActive('/worklist') ? ' active' : ''}`} onClick={() => navigate('/worklist')}>
              <div className={`sidebar-nav-icon${isActive('/worklist') ? ' active' : ''}`}>
                <img src={`${BASE}/icons/svg-35.svg`} alt="" />
              </div>
              <span className="sidebar-nav-text">Worklist</span>
            </button>
            <button className={`sidebar-nav-item${isActive('/marketplace') ? ' active' : ''}`} onClick={() => navigate('/marketplace')}>
              <div className={`sidebar-nav-icon${isActive('/marketplace') ? ' active' : ''}`}>
                <img src={`${BASE}/icons/svg-36.svg`} alt="" />
              </div>
              <span className="sidebar-nav-text">Marketplace</span>
            </button>
            <button className={`sidebar-nav-item${isActive('/projects') ? ' active' : ''}`} onClick={() => navigate('/projects')}>
              <div className={`sidebar-nav-icon${isActive('/projects') ? ' active' : ''}`}>
                <img src={`${BASE}/icons/svg-37.svg`} alt="" />
              </div>
              <span className="sidebar-nav-text">Projects</span>
            </button>
            <button className={`sidebar-nav-item${isActive('/favorites') ? ' active' : ''}`} onClick={() => navigate('/favorites')}>
              <div className={`sidebar-nav-icon${isActive('/favorites') ? ' active' : ''}`}>
                <img src={`${BASE}/icons/svg-38.svg`} alt="" />
              </div>
              <span className="sidebar-nav-text">Favorites</span>
            </button>
          </nav>
        </div>
        <div className="sidebar-sections">
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span className="sidebar-section-title">Projects</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="" className={`sidebar-section-chevron${!projectsExpanded ? ' collapsed' : ''}`} />
            </button>
            {projectsExpanded && (
              <div className="sidebar-section-list">
                <button className="sidebar-section-item" onClick={() => {}}>
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-570.svg`} alt="" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Create Project</span>
                  </div>
                </button>
                <button className="sidebar-section-item" onClick={() => navigate('/projects')}>
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-571.svg`} alt="" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Rein…</span>
                  </div>
                  <div className="sidebar-section-item-actions">
                    <img src={`${BASE}/icons/svg-42.svg`} alt="" className="sidebar-section-item-chevron" />
                  </div>
                </button>
                <button className="sidebar-section-item" onClick={() => navigate('/projects')}>
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-574.svg`} alt="" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </button>
                <button className="sidebar-section-item" onClick={() => navigate('/projects')}>
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-576.svg`} alt="" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span className="sidebar-section-title">Recent Chats</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="" className={`sidebar-section-chevron${!chatsExpanded ? ' collapsed' : ''}`} />
            </button>
            {chatsExpanded && (
              <div className="sidebar-section-list">
                <button className="sidebar-section-item" onClick={() => {}}>
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-579.svg`} alt="" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Start new chat</span>
                  </div>
                </button>
                <button className="sidebar-section-item" onClick={() => {}}>
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-580.svg`} alt="" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </button>
                <button className="sidebar-section-item" onClick={() => {}}>
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-582.svg`} alt="" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </button>
                <button className="sidebar-section-item" onClick={() => {}}>
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-584.svg`} alt="" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setArchivesExpanded(!archivesExpanded)}>
              <span className="sidebar-section-title">Archives</span>
              <img src={`${BASE}/icons/svg-56.svg`} alt="" className={`sidebar-section-chevron${!archivesExpanded ? ' collapsed' : ''}`} />
            </button>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-avatar">
            <div className="sidebar-user-avatar-img" style={{ background: '#F3F5F7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 500, color: '#1B203C' }}>
              {user?.user_name?.charAt(0) || 'M'}
            </div>
            <span className="sidebar-user-status"></span>
          </div>
          <div className="sidebar-user-info">
            <span className="sidebar-user-name">{user?.user_name || 'Matthew Hogger'}</span>
            <span className="sidebar-user-role">{user?.role || 'Solution Architect'}</span>
          </div>
        </div>
      </aside>
      <main className="main-content">
        {children}
        <footer className="page-footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
      <button className="ai-chat-btn" onClick={() => {}}>
        <img src={`${BASE}/icons/svg-35.svg`} alt="AI Chat" style={{ filter: 'brightness(0) invert(1)' }} />
      </button>
    </div>
  );
};

export default Layout;