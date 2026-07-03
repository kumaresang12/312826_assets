import { useLocation, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-wrapper">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/vector-14.svg`} alt="Logo" style={{ width: 25, height: 26 }} />
          <img src={`${BASE}/icons/vector-251.svg`} alt="divider" className="header-logo-divider" style={{ width: 1, height: 28, opacity: 0.7 }} />
          <div className="header-logo-text">
            <img src={`${BASE}/icons/group-2061.svg`} alt="icon" style={{ width: 24, height: 24 }} />
            <span style={{ display: 'flex', gap: 2, marginLeft: 8 }}>
              <img src={`${BASE}/icons/vector-13.svg`} alt="R" style={{ width: 12, height: 16 }} />
              <img src={`${BASE}/icons/vector-12.svg`} alt="E" style={{ width: 10, height: 16 }} />
              <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ width: 1, height: 16 }} />
              <img src={`${BASE}/icons/vector-10.svg`} alt="N" style={{ width: 13, height: 16 }} />
              <img src={`${BASE}/icons/vector-9.svg`} alt="V" style={{ width: 13, height: 16 }} />
              <img src={`${BASE}/icons/vector-8.svg`} alt="E" style={{ width: 10, height: 16 }} />
              <img src={`${BASE}/icons/vector-7.svg`} alt="N" style={{ width: 13, height: 16 }} />
              <img src={`${BASE}/icons/vector-6.svg`} alt="T" style={{ width: 12, height: 16 }} />
              <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ width: 1, height: 16 }} />
              <img src={`${BASE}/icons/vector-4.svg`} alt="O" style={{ width: 14, height: 17 }} />
              <img src={`${BASE}/icons/vector-3.svg`} alt="N" style={{ width: 13, height: 16 }} />
              <img src={`${BASE}/icons/vector-2.svg`} alt="." style={{ width: 2, height: 2, alignSelf: 'flex-end', marginBottom: 0 }} />
              <img src={`${BASE}/icons/vector-1.svg`} alt="A" style={{ width: 13, height: 16 }} />
              <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ width: 1, height: 16 }} />
            </span>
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
            <span className="notification-badge"></span>
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <button className="sidebar-new-chat" onClick={() => {}}>
            <div className="sidebar-new-chat-icon">
              <img src={`${BASE}/icons/svg-49.svg`} alt="New Chat" style={{ width: 18, height: 18, margin: 9 }} />
            </div>
            <span className="sidebar-new-chat-text">New Chat</span>
          </button>
        </div>
        <nav className="sidebar-nav">
          <button className="sidebar-nav-item" onClick={() => navigate('/dashboard')}>
            <div className={`sidebar-nav-icon ${isActive('/dashboard') ? 'active' : ''}`}>
              <img src={`${BASE}/icons/svg-34.svg`} alt="Dashboard" />
            </div>
            <span className={`sidebar-nav-text ${isActive('/dashboard') ? 'active' : ''}`}>Dashboard</span>
          </button>
          <button className="sidebar-nav-item" onClick={() => navigate('/worklist')}>
            <div className={`sidebar-nav-icon ${isActive('/worklist') ? 'active' : ''}`}>
              <img src={`${BASE}/icons/svg-35.svg`} alt="Worklist" />
            </div>
            <span className={`sidebar-nav-text ${isActive('/worklist') ? 'active' : ''}`}>Worklist</span>
          </button>
          <button className="sidebar-nav-item" onClick={() => navigate('/marketplace')}>
            <div className={`sidebar-nav-icon ${isActive('/marketplace') ? 'active' : ''}`}>
              <img src={`${BASE}/icons/svg-36.svg`} alt="Marketplace" />
            </div>
            <span className={`sidebar-nav-text ${isActive('/marketplace') ? 'active' : ''}`}>Marketplace</span>
          </button>
          <button className="sidebar-nav-item" onClick={() => navigate('/projects')}>
            <div className={`sidebar-nav-icon ${isActive('/projects') ? 'active' : ''}`}>
              <img src={`${BASE}/icons/svg-37.svg`} alt="Projects" />
            </div>
            <span className={`sidebar-nav-text ${isActive('/projects') ? 'active' : ''}`}>Projects</span>
          </button>
          <button className="sidebar-nav-item" onClick={() => navigate('/favorites')}>
            <div className={`sidebar-nav-icon ${isActive('/favorites') ? 'active' : ''}`}>
              <img src={`${BASE}/icons/svg-38.svg`} alt="Favorites" />
            </div>
            <span className={`sidebar-nav-text ${isActive('/favorites') ? 'active' : ''}`}>Favorites</span>
          </button>
        </nav>
        <div className="sidebar-content">
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <button className="sidebar-section-header">
              <span className="sidebar-section-title">Projects</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="expand" className="sidebar-section-chevron" />
            </button>
            <div className="sidebar-section-items">
              <button className="sidebar-item" onClick={() => navigate('/projects/create')}>
                <img src={`${BASE}/icons/svg-40.svg`} alt="Create" className="sidebar-item-icon" />
                <span className="sidebar-item-text">Create Project</span>
              </button>
              <button className="sidebar-item" onClick={() => {}}>
                <img src={`${BASE}/icons/svg-41.svg`} alt="Project" className="sidebar-item-icon" />
                <span className="sidebar-item-text">Technology Rein…</span>
                <div className="sidebar-item-actions">
                  <img src={`${BASE}/icons/svg-42.svg`} alt="expand" className="sidebar-item-chevron" />
                </div>
              </button>
              <button className="sidebar-item" onClick={() => {}}>
                <img src={`${BASE}/icons/svg-44.svg`} alt="Project" className="sidebar-item-icon" />
                <span className="sidebar-item-text">Technology Reinve…</span>
              </button>
              <button className="sidebar-item" onClick={() => {}}>
                <img src={`${BASE}/icons/svg-46.svg`} alt="Project" className="sidebar-item-icon" />
                <span className="sidebar-item-text">Technology Reinve…</span>
              </button>
            </div>
          </div>
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <button className="sidebar-section-header">
              <span className="sidebar-section-title">Recent Chats</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="expand" className="sidebar-section-chevron" />
            </button>
            <div className="sidebar-section-items">
              <button className="sidebar-item" onClick={() => {}}>
                <img src={`${BASE}/icons/svg-49.svg`} alt="New" className="sidebar-item-icon" />
                <span className="sidebar-item-text">Start new chat</span>
              </button>
              <button className="sidebar-item" onClick={() => {}}>
                <img src={`${BASE}/icons/svg-50.svg`} alt="Chat" className="sidebar-item-icon" />
                <span className="sidebar-item-text">Technology Reinve…</span>
              </button>
              <button className="sidebar-item" onClick={() => {}}>
                <img src={`${BASE}/icons/svg-52.svg`} alt="Chat" className="sidebar-item-icon" />
                <span className="sidebar-item-text">Technology Reinve…</span>
              </button>
              <button className="sidebar-item" onClick={() => {}}>
                <img src={`${BASE}/icons/svg-54.svg`} alt="Chat" className="sidebar-item-icon" />
                <span className="sidebar-item-text">Technology Reinve…</span>
              </button>
            </div>
          </div>
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => navigate('/archives')}>
              <span className="sidebar-section-title">Archives</span>
              <img src={`${BASE}/icons/svg-56.svg`} alt="expand" className="sidebar-section-chevron" />
            </button>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">
              <div className="sidebar-user-avatar-img" style={{ background: '#F3F5F7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 500, color: '#1B203C' }}>MH</div>
              <span className="sidebar-user-status"></span>
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">Matthew Hogger</span>
              <span className="sidebar-user-role">Solution Architect</span>
            </div>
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
}