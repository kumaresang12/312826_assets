import { useLocation, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: 'svg-34.svg' },
    { path: '/worklist', label: 'Worklist', icon: 'svg-35.svg' },
    { path: '/marketplace', label: 'Marketplace', icon: 'svg-36.svg' },
    { path: '/projects', label: 'Projects', icon: 'svg-37.svg' },
    { path: '/favorites', label: 'Favorites', icon: 'svg-38.svg' }
  ];

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/group-2061.svg`} alt="Logo" className="header-logo-icon" style={{ width: 24, height: 24 }} />
          <span className="header-logo-text">
            <span>RE</span><span>INVENTION.AI</span>
          </span>
        </div>
        <div className="header-actions">
          <button className="header-action-btn" type="button">
            <img src={`${BASE}/icons/svg-31.svg`} alt="Search" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-action-btn" type="button">
            <img src={`${BASE}/icons/svg-32.svg`} alt="Theme" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-action-btn" type="button">
            <img src={`${BASE}/icons/svg-33.svg`} alt="Notifications" style={{ width: 20, height: 20 }} />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <div className="sidebar-new-chat">
              <div className="sidebar-new-chat-icon">
                <img src={`${BASE}/icons/svg-45.svg`} alt="AI" style={{ width: 34, height: 34 }} />
              </div>
              <span className="sidebar-new-chat-text">New Chat</span>
            </div>
          </div>
          <nav className="sidebar-nav">
            {navItems.map((item) => (
              <a
                key={item.path}
                className={`sidebar-nav-item ${location.pathname === item.path ? 'active' : ''}`}
                onClick={() => navigate(item.path)}
              >
                <div className="sidebar-nav-icon">
                  <img src={`${BASE}/icons/${item.icon}`} alt={item.label} style={{ width: 22, height: 22 }} />
                </div>
                <span className="sidebar-nav-text">{item.label}</span>
              </a>
            ))}
          </nav>
          <div className="sidebar-section">
            <div className="sidebar-section-header">
              <span className="sidebar-section-title">Projects</span>
              <img src={`${BASE}/icons/svg-47.svg`} alt="Toggle" className="sidebar-section-toggle" style={{ width: 16, height: 16 }} />
            </div>
            <div className="sidebar-section-content">
              <div className="sidebar-project-item" onClick={() => navigate('/projects/new')}>
                <div className="sidebar-project-icon">
                  <img src={`${BASE}/icons/svg-39.svg`} alt="Create" style={{ width: 24, height: 24 }} />
                </div>
                <span className="sidebar-project-text">Create Project</span>
              </div>
              <div className="sidebar-project-item">
                <div className="sidebar-project-icon">
                  <img src={`${BASE}/icons/svg-40.svg`} alt="Project" style={{ width: 24, height: 24 }} />
                </div>
                <span className="sidebar-project-text">Technology Reinv...</span>
                <img src={`${BASE}/icons/svg-49.svg`} alt="Menu" className="sidebar-project-menu" style={{ width: 20, height: 20 }} />
              </div>
              <div className="sidebar-project-item">
                <div className="sidebar-project-icon">
                  <img src={`${BASE}/icons/svg-40.svg`} alt="Project" style={{ width: 24, height: 24 }} />
                </div>
                <span className="sidebar-project-text">Technology Reinventi...</span>
              </div>
              <div className="sidebar-project-item">
                <div className="sidebar-project-icon">
                  <img src={`${BASE}/icons/svg-40.svg`} alt="Project" style={{ width: 24, height: 24 }} />
                </div>
                <span className="sidebar-project-text">Technology Reinventi...</span>
              </div>
            </div>
          </div>
          <div className="sidebar-section">
            <div className="sidebar-section-header">
              <span className="sidebar-section-title">Recent Chats</span>
              <img src={`${BASE}/icons/svg-47.svg`} alt="Toggle" className="sidebar-section-toggle" style={{ width: 16, height: 16 }} />
            </div>
            <div className="sidebar-section-content">
              <div className="sidebar-project-item">
                <div className="sidebar-project-icon">
                  <img src={`${BASE}/icons/svg-41.svg`} alt="Chat" style={{ width: 24, height: 24 }} />
                </div>
                <span className="sidebar-project-text">Start new chat</span>
              </div>
              <div className="sidebar-project-item">
                <div className="sidebar-project-icon">
                  <img src={`${BASE}/icons/svg-40.svg`} alt="Chat" style={{ width: 24, height: 24 }} />
                </div>
                <span className="sidebar-project-text">Technology Reinven...</span>
                <img src={`${BASE}/icons/svg-49.svg`} alt="Menu" className="sidebar-project-menu" style={{ width: 20, height: 20 }} />
              </div>
              <div className="sidebar-project-item">
                <div className="sidebar-project-icon">
                  <img src={`${BASE}/icons/svg-40.svg`} alt="Chat" style={{ width: 24, height: 24 }} />
                </div>
                <span className="sidebar-project-text">Technology Reinventi...</span>
              </div>
              <div className="sidebar-project-item">
                <div className="sidebar-project-icon">
                  <img src={`${BASE}/icons/svg-40.svg`} alt="Chat" style={{ width: 24, height: 24 }} />
                </div>
                <span className="sidebar-project-text">Technology Reinventi...</span>
              </div>
            </div>
          </div>
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => navigate('/projects/archived')}>
              <span className="sidebar-section-title">Archives</span>
              <img src={`${BASE}/icons/svg-46.svg`} alt="Arrow" style={{ width: 16, height: 16 }} />
            </div>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">
              <span style={{ color: '#fff', fontSize: 14, fontWeight: 500 }}>MH</span>
            </div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">Matthew Hogger</div>
              <div className="sidebar-user-role">Solution Architect</div>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}