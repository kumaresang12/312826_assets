import { useLocation, useNavigate } from 'react-router-dom';
interface LayoutProps {
  children: React.ReactNode;
}
function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const isActive = (path: string) => location.pathname === path;
  return (
    <div className="app-layout">
      <header className="app-header">
        <div className="app-header-logo">
          <svg width="264" height="30" viewBox="0 0 264 30" fill="none">
            <text x="60" y="20" fill="#1D163D" fontSize="14" fontWeight="500" fontFamily="Inter">REINVENTION.AI</text>
          </svg>
        </div>
        <div className="app-header-actions">
          <button className="app-header-icon-btn" aria-label="Search">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="2"/>
              <path d="M14 14l4 4" stroke="currentColor" strokeWidth="2"/>
            </svg>
          </button>
          <button className="app-header-icon-btn" aria-label="Settings">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="2"/>
            </svg>
          </button>
          <button className="app-header-icon-btn" aria-label="Notifications">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M10 2a6 6 0 0 1 6 6v4l2 2H2l2-2V8a6 6 0 0 1 6-6z" stroke="currentColor" strokeWidth="2"/>
              <path d="M8 18a2 2 0 0 0 4 0" stroke="currentColor" strokeWidth="2"/>
            </svg>
          </button>
        </div>
      </header>
      <aside className="app-sidebar">
        <div className="app-sidebar-top">
          <div className="app-sidebar-new-chat">
            <button className="app-sidebar-new-chat-btn">
              <div className="app-sidebar-new-chat-icon">
                <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                  <path d="M11 5v12M5 11h12" stroke="#75787A" strokeWidth="2"/>
                </svg>
              </div>
              <span className="app-sidebar-new-chat-text">New Chat</span>
            </button>
          </div>
          <nav className="app-sidebar-nav">
            <button className={`app-sidebar-nav-item ${isActive('/dashboard') ? 'active' : ''}`} onClick={() => navigate('/dashboard')}>
              <div className="app-sidebar-nav-icon">
                <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                  <rect x="3" y="3" width="7" height="7" stroke={isActive('/dashboard') ? '#fff' : '#75787A'} strokeWidth="1"/>
                  <rect x="3" y="12" width="7" height="7" stroke={isActive('/dashboard') ? '#fff' : '#75787A'} strokeWidth="1"/>
                  <rect x="12" y="3" width="7" height="7" stroke={isActive('/dashboard') ? '#fff' : '#75787A'} strokeWidth="1"/>
                  <rect x="12" y="12" width="7" height="7" stroke={isActive('/dashboard') ? '#fff' : '#75787A'} strokeWidth="1"/>
                </svg>
              </div>
              <span className="app-sidebar-nav-text">Dashboard</span>
            </button>
            <button className={`app-sidebar-nav-item ${isActive('/worklist') ? 'active' : ''}`} onClick={() => navigate('/worklist')}>
              <div className="app-sidebar-nav-icon">
                <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                  <path d="M4 4h14v14H4z" stroke={isActive('/worklist') ? '#fff' : '#75787A'} strokeWidth={isActive('/worklist') ? '2' : '1'}/>
                  <path d="M8 11h6" stroke={isActive('/worklist') ? '#fff' : '#75787A'} strokeWidth={isActive('/worklist') ? '2' : '1'}/>
                </svg>
              </div>
              <span className="app-sidebar-nav-text">Worklist</span>
            </button>
            <button className={`app-sidebar-nav-item ${isActive('/marketplace') ? 'active' : ''}`} onClick={() => navigate('/marketplace')}>
              <div className="app-sidebar-nav-icon">
                <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                  <rect x="3" y="3" width="6" height="6" stroke={isActive('/marketplace') ? '#fff' : '#75787A'} strokeWidth="1"/>
                  <rect x="13" y="3" width="6" height="6" stroke={isActive('/marketplace') ? '#fff' : '#75787A'} strokeWidth="1"/>
                  <rect x="13" y="13" width="6" height="6" stroke={isActive('/marketplace') ? '#fff' : '#75787A'} strokeWidth="1"/>
                  <rect x="3" y="13" width="6" height="6" stroke={isActive('/marketplace') ? '#fff' : '#75787A'} strokeWidth="1"/>
                </svg>
              </div>
              <span className="app-sidebar-nav-text">Marketplace</span>
            </button>
            <button className={`app-sidebar-nav-item ${isActive('/projects') ? 'active' : ''}`} onClick={() => navigate('/projects')}>
              <div className="app-sidebar-nav-icon">
                <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                  <path d="M3 3h16v13H3z" stroke={isActive('/projects') ? '#fff' : '#75787A'} strokeWidth="1"/>
                  <path d="M8 10h6v3H8z" stroke={isActive('/projects') ? '#fff' : '#75787A'} strokeWidth="1"/>
                </svg>
              </div>
              <span className="app-sidebar-nav-text">Projects</span>
            </button>
            <button className={`app-sidebar-nav-item ${isActive('/favorites') ? 'active' : ''}`} onClick={() => navigate('/favorites')}>
              <div className="app-sidebar-nav-icon">
                <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                  <path d="M11 3l2.5 5 5.5 0.8-4 3.9 0.9 5.3-4.9-2.6-4.9 2.6 0.9-5.3-4-3.9 5.5-0.8z" stroke={isActive('/favorites') ? '#fff' : '#75787A'} strokeWidth="1"/>
                </svg>
              </div>
              <span className="app-sidebar-nav-text">Favorites</span>
            </button>
          </nav>
          <div className="app-sidebar-divider"></div>
          <div className="app-sidebar-section">
            <div className="app-sidebar-section-header">
              <span className="app-sidebar-section-title">Projects</span>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M4 5l3 3 3-3" stroke="#1B203C" strokeWidth="1"/>
              </svg>
            </div>
            <div className="app-sidebar-section-items">
              <button className="app-sidebar-section-item">
                <svg className="app-sidebar-section-item-icon" width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M9 7v4M7 10h4" stroke="currentColor" strokeWidth="1"/>
                  <path d="M2 2h13v13H2z" stroke="currentColor" strokeWidth="1"/>
                </svg>
                <span className="app-sidebar-section-item-text">Create Project</span>
              </button>
              <button className="app-sidebar-section-item">
                <svg className="app-sidebar-section-item-icon" width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M2 2h13v11H2z" stroke="currentColor" strokeWidth="1"/>
                  <path d="M7 8h4v3H7z" stroke="currentColor" strokeWidth="1"/>
                </svg>
                <span className="app-sidebar-section-item-text">Technology Rein…</span>
              </button>
            </div>
          </div>
          <div className="app-sidebar-divider"></div>
          <div className="app-sidebar-section">
            <div className="app-sidebar-section-header">
              <span className="app-sidebar-section-title">Recent Chats</span>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M4 5l3 3 3-3" stroke="#1B203C" strokeWidth="1"/>
              </svg>
            </div>
            <div className="app-sidebar-section-items">
              <button className="app-sidebar-section-item">
                <svg className="app-sidebar-section-item-icon" width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M9 7v4M7 10h4" stroke="currentColor" strokeWidth="1"/>
                  <path d="M2 2h13v11H2z" stroke="currentColor" strokeWidth="1"/>
                </svg>
                <span className="app-sidebar-section-item-text">Start new chat</span>
              </button>
            </div>
          </div>
          <div className="app-sidebar-divider"></div>
          <div className="app-sidebar-section">
            <div className="app-sidebar-section-header">
              <span className="app-sidebar-section-title">Archives</span>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M9 4l-3 3 3 3" stroke="#1B203C" strokeWidth="1"/>
              </svg>
            </div>
          </div>
        </div>
        <div className="app-sidebar-user">
          <div className="app-sidebar-user-info">
            <div className="app-sidebar-user-avatar-wrap">
              <div className="app-sidebar-user-avatar"></div>
              <div className="app-sidebar-user-status"></div>
            </div>
            <div className="app-sidebar-user-details">
              <div className="app-sidebar-user-name">Matthew Hogger</div>
              <div className="app-sidebar-user-role">Solution Architect</div>
            </div>
          </div>
        </div>
      </aside>
      <main className="app-main">
        <div className="app-main-content">{children}</div>
        <footer className="app-footer">
          <p className="app-footer-text">© 2026 Accenture. All rights reserved.</p>
        </footer>
      </main>
    </div>
  );
}
export default Layout;