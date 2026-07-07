import { useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { BASE, get_current_user } from '../api-client';
import type { UserResponse } from '../types';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [recentChatsOpen, setRecentChatsOpen] = useState(true);
  useEffect(() => {
    const loadUser = async () => {
      try {
        const userData = await get_current_user();
        setUser(userData);
      } catch (e) {
        console.error('Failed to load user:', e);
      }
    };
    loadUser();
  }, []);
  const isActive = (path: string) => location.pathname === path;
  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: 'svg-34.svg', activeIcon: 'svg-34.svg' },
    { path: '/worklist', label: 'Worklist', icon: 'svg-35.svg', activeIcon: 'svg-35.svg' },
    { path: '/marketplace', label: 'Marketplace', icon: 'svg-36.svg', activeIcon: 'svg-36.svg' },
    { path: '/projects', label: 'Projects', icon: 'svg-34.svg', activeIcon: 'svg-34.svg' },
    { path: '/favorites', label: 'Favorites', icon: 'svg-34.svg', activeIcon: 'svg-34.svg' },
  ];
  const projectItems = [
    { label: 'Technology Rein…', hasChevron: true },
    { label: 'Technology Reinve…', hasChevron: false },
    { label: 'Technology Reinve…', hasChevron: false },
  ];
  const recentChatItems = [
    { label: 'Start new chat', isNew: true },
    { label: 'Technology Reinve…', isNew: false },
    { label: 'Technology Reinve…', isNew: false },
    { label: 'Technology Reinve…', isNew: false },
  ];
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <div className="header-logo-icon">
            <img src={`${BASE}/icons/vector-14.svg`} alt="Accenture" style={{ width: 25, height: 26 }} />
            <img src={`${BASE}/icons/vector-251.svg`} alt="" className="header-logo-divider" />
            <img src={`${BASE}/icons/group-2061.svg`} alt="Reinvention" style={{ width: 24, height: 24 }} />
          </div>
          <div className="header-logo-text">
            <img src={`${BASE}/icons/vector-13.svg`} alt="" style={{ width: 12, height: 16 }} />
            <img src={`${BASE}/icons/vector-12.svg`} alt="" style={{ width: 10, height: 16 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="" style={{ width: 1, height: 16 }} />
            <img src={`${BASE}/icons/vector-10.svg`} alt="" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-9.svg`} alt="" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-8.svg`} alt="" style={{ width: 10, height: 16 }} />
            <img src={`${BASE}/icons/vector-7.svg`} alt="" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="" style={{ width: 1, height: 16 }} />
            <img src={`${BASE}/icons/vector-4.svg`} alt="" style={{ width: 14, height: 17 }} />
            <img src={`${BASE}/icons/vector-3.svg`} alt="" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-2.svg`} alt="" style={{ width: 2, height: 2 }} />
            <img src={`${BASE}/icons/vector-1.svg`} alt="" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="" style={{ width: 1, height: 16 }} />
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
        <div className="sidebar-new-chat">
          <div className="nav-item" onClick={() => navigate('/worklist')}>
            <div className="nav-item-icon">
              <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--color-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: 16 }}>✨</span>
              </div>
            </div>
            <span className="nav-item-label">New Chat</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <div
              key={item.path}
              className={`nav-item ${isActive(item.path) ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <div className={`nav-item-icon ${isActive(item.path) ? 'active' : ''}`}>
                <img
                  src={`${BASE}/icons/${item.icon}`}
                  alt={item.label}
                  style={{ filter: isActive(item.path) ? 'brightness(0) invert(1)' : 'none' }}
                />
              </div>
              <span className="nav-item-label">{item.label}</span>
            </div>
          ))}
        </nav>
        <div className="sidebar-sections">
          <div className="sidebar-section-divider">
            <div className="sidebar-section-divider-line" />
          </div>
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)} type="button">
              <span className="sidebar-section-title">Projects</span>
              <img
                src={`${BASE}/icons/svg-42.svg`}
                alt=""
                className="sidebar-section-chevron"
                style={{ transform: projectsOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }}
              />
            </button>
            {projectsOpen && (
              <div className="sidebar-section-items">
                <div className="sidebar-section-item">
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-44.svg`} alt="" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-label">Create Project</span>
                  </div>
                </div>
                {projectItems.map((item, idx) => (
                  <div key={idx} className="sidebar-section-item">
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/svg-44.svg`} alt="" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-label">{item.label}</span>
                    </div>
                    {item.hasChevron && (
                      <div className="sidebar-section-item-actions">
                        <img src={`${BASE}/icons/svg-42.svg`} alt="" className="sidebar-section-item-chevron" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-section-divider">
            <div className="sidebar-section-divider-line" />
          </div>
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setRecentChatsOpen(!recentChatsOpen)} type="button">
              <span className="sidebar-section-title">Recent Chats</span>
              <img
                src={`${BASE}/icons/svg-48.svg`}
                alt=""
                className="sidebar-section-chevron"
                style={{ transform: recentChatsOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }}
              />
            </button>
            {recentChatsOpen && (
              <div className="sidebar-section-items">
                {recentChatItems.map((item, idx) => (
                  <div key={idx} className="sidebar-section-item">
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/svg-50.svg`} alt="" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-label">{item.label}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-section-divider">
            <div className="sidebar-section-divider-line" />
          </div>
          <div className="sidebar-section">
            <button className="sidebar-section-header" type="button">
              <span className="sidebar-section-title">Archives</span>
              <img src={`${BASE}/icons/svg-42.svg`} alt="" className="sidebar-section-chevron" style={{ transform: 'rotate(-90deg)' }} />
            </button>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-content">
            <div className="sidebar-user-avatar">
              <div className="sidebar-user-avatar-img" style={{ background: 'var(--color-bg)' }} />
              <span className="sidebar-user-status" />
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">{user?.name || 'Matthew Hogger'}</span>
              <span className="sidebar-user-role">{user?.role || 'Solution Architect'}</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="main-content-inner">
          {children}
        </div>
        <footer className="footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
      <button className="fab-button" type="button">
        <div style={{ width: 28, height: 28, background: 'white', borderRadius: '50%', opacity: 0.9 }} />
      </button>
    </div>
  );
}