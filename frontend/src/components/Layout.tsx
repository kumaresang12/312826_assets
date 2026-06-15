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
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/vector-14.svg`} alt="Logo" className="header-logo-icon" />
          <div className="header-logo-divider" />
          <img src={`${BASE}/icons/group-2061.svg`} alt="Group" className="header-logo-group" />
          <div className="header-logo-text">
            <img src={`${BASE}/icons/vector-13.svg`} alt="R" style={{ width: 12, height: 16 }} />
            <img src={`${BASE}/icons/vector-12.svg`} alt="E" style={{ width: 10, height: 16 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ width: 1, height: 16 }} />
            <img src={`${BASE}/icons/vector-7.svg`} alt="N" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-9.svg`} alt="V" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-8.svg`} alt="E" style={{ width: 10, height: 16 }} />
            <img src={`${BASE}/icons/vector-7.svg`} alt="N" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-6.svg`} alt="T" style={{ width: 12, height: 16 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ width: 1, height: 16 }} />
            <img src={`${BASE}/icons/vector-4.svg`} alt="O" style={{ width: 14, height: 17 }} />
            <img src={`${BASE}/icons/vector-3.svg`} alt="N" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector-2.svg`} alt="dot" style={{ width: 2, height: 2 }} />
            <img src={`${BASE}/icons/vector-1.svg`} alt="A" style={{ width: 13, height: 16 }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ width: 1, height: 16 }} />
          </div>
        </div>
        <div className="header-actions">
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-21.svg`} alt="Search" />
          </button>
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-22.svg`} alt="Theme" />
          </button>
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-23.svg`} alt="Notifications" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-new-chat">
          <button className="sidebar-new-chat-btn" onClick={() => navigate('/chats')}>
            <div className="sidebar-new-chat-avatar">
              <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'linear-gradient(160deg, #64C4BC 0%, #C09559 100%)' }} />
            </div>
            <span className="sidebar-new-chat-text">New Chat</span>
          </button>
        </div>
        <nav className="sidebar-nav">
          <button className="sidebar-nav-item" onClick={() => navigate('/dashboard')}>
            <div className={`sidebar-nav-item-icon ${isActive('/dashboard') ? 'active' : ''}`}>
              <img src={`${BASE}/icons/svg-24.svg`} alt="Dashboard" />
            </div>
            <span className={`sidebar-nav-item-text ${isActive('/dashboard') ? 'active' : ''}`}>Dashboard</span>
          </button>
          <button className="sidebar-nav-item" onClick={() => navigate('/worklist')}>
            <div className={`sidebar-nav-item-icon ${isActive('/worklist') ? 'active' : ''}`}>
              <img src={`${BASE}/icons/svg-25.svg`} alt="Worklist" />
            </div>
            <span className={`sidebar-nav-item-text ${isActive('/worklist') ? 'active' : ''}`}>Worklist</span>
          </button>
          <button className="sidebar-nav-item" onClick={() => navigate('/marketplace')}>
            <div className={`sidebar-nav-item-icon ${isActive('/marketplace') ? 'active' : ''}`}>
              <img src={`${BASE}/icons/svg-26.svg`} alt="Marketplace" />
            </div>
            <span className={`sidebar-nav-item-text ${isActive('/marketplace') ? 'active' : ''}`}>Marketplace</span>
          </button>
          <button className="sidebar-nav-item" onClick={() => navigate('/projects')}>
            <div className={`sidebar-nav-item-icon ${isActive('/projects') ? 'active' : ''}`}>
              <img src={`${BASE}/icons/svg-27.svg`} alt="Projects" />
            </div>
            <span className={`sidebar-nav-item-text ${isActive('/projects') ? 'active' : ''}`}>Projects</span>
          </button>
          <button className="sidebar-nav-item" onClick={() => navigate('/favorites')}>
            <div className={`sidebar-nav-item-icon ${isActive('/favorites') ? 'active' : ''}`}>
              <img src={`${BASE}/icons/svg-28.svg`} alt="Favorites" />
            </div>
            <span className={`sidebar-nav-item-text ${isActive('/favorites') ? 'active' : ''}`}>Favorites</span>
          </button>
        </nav>
        <div className="sidebar-middle">
          <div className="sidebar-middle-content">
            <div className="sidebar-divider"><div className="sidebar-divider-line" /></div>
            <div className="sidebar-section">
              <button className="sidebar-section-header">
                <span className="sidebar-section-title">Projects</span>
                <img src={`${BASE}/icons/svg-29.svg`} alt="Expand" className="sidebar-section-chevron" />
              </button>
              <div className="sidebar-section-list">
                <button className="sidebar-section-item" onClick={() => navigate('/projects')}>
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-30.svg`} alt="Create" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Create Project</span>
                  </div>
                </button>
                <button className="sidebar-section-item" onClick={() => {}}>
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-31.svg`} alt="Project" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Rein…</span>
                  </div>
                  <div className="sidebar-section-item-actions">
                    <img src={`${BASE}/icons/svg-32.svg`} alt="Expand" className="sidebar-section-item-chevron" />
                  </div>
                </button>
                <button className="sidebar-section-item" onClick={() => {}}>
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-34.svg`} alt="Project" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </button>
                <button className="sidebar-section-item" onClick={() => {}}>
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-36.svg`} alt="Project" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </button>
              </div>
            </div>
            <div className="sidebar-divider"><div className="sidebar-divider-line" /></div>
            <div className="sidebar-section">
              <button className="sidebar-section-header">
                <span className="sidebar-section-title">Recent Chats</span>
                <img src={`${BASE}/icons/svg-29.svg`} alt="Expand" className="sidebar-section-chevron" />
              </button>
              <div className="sidebar-section-list">
                <button className="sidebar-section-item" onClick={() => navigate('/chats')}>
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-39.svg`} alt="New Chat" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Start new chat</span>
                  </div>
                </button>
                <button className="sidebar-section-item" onClick={() => {}}>
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-40.svg`} alt="Chat" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </button>
                <button className="sidebar-section-item" onClick={() => {}}>
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-42.svg`} alt="Chat" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </button>
                <button className="sidebar-section-item" onClick={() => {}}>
                  <div className="sidebar-section-item-content">
                    <img src={`${BASE}/icons/svg-44.svg`} alt="Chat" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Technology Reinve…</span>
                  </div>
                </button>
              </div>
            </div>
            <div className="sidebar-divider"><div className="sidebar-divider-line" /></div>
            <div className="sidebar-section">
              <button className="sidebar-section-header">
                <span className="sidebar-section-title">Archives</span>
                <img src={`${BASE}/icons/svg-46.svg`} alt="Expand" className="sidebar-section-chevron" />
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-content">
            <div className="sidebar-user-avatar">
              <div className="sidebar-user-avatar-img" style={{ background: '#F3F5F7' }} />
              <div className="sidebar-user-avatar-status" />
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">Matthew Hogger</span>
              <span className="sidebar-user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="main-content-inner">
          {children}
        </div>
        <button className="floating-chat-btn" onClick={() => navigate('/chats')}>
          <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'rgba(255,255,255,0.2)' }} />
        </button>
      </main>
    </div>
  );
}