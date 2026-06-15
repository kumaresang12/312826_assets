import { useLocation, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="dashboard-layout">
      <header className="dashboard-header">
        <div className="dashboard-header-logo">
          <div className="dashboard-logo-icon">
            <img src={`${BASE}/icons/group-2061-3.svg`} alt="Logo" style={{ width: 24, height: 24 }} />
          </div>
          <span className="dashboard-logo-text">
            <span className="dashboard-logo-re">RE</span>
            <span className="dashboard-logo-invention">INVENTION.AI</span>
          </span>
        </div>
        <div className="dashboard-header-actions">
          <button className="dashboard-header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" style={{ width: 20, height: 20 }} />
          </button>
          <button className="dashboard-header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" style={{ width: 20, height: 20 }} />
          </button>
          <button className="dashboard-header-action-btn dashboard-header-notification" onClick={() => {}}>
            <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" style={{ width: 20, height: 20 }} />
            <span className="dashboard-notification-badge" />
          </button>
        </div>
      </header>
      <aside className="dashboard-sidebar">
        <div className="dashboard-sidebar-content">
          <nav className="dashboard-sidebar-nav">
            <div className="dashboard-nav-section">
              <button className={`dashboard-nav-item ${isActive('/dashboard') ? 'active' : ''}`} onClick={() => navigate('/dashboard')}>
                <div className={`dashboard-nav-icon ${isActive('/dashboard') ? 'active' : ''}`}>
                  <img src={`${BASE}/icons/stars-01.svg`} alt="AI Starters" style={{ width: 22, height: 22 }} />
                </div>
                <span className="dashboard-nav-text">AI Starters</span>
              </button>
            </div>
            <div className="dashboard-nav-menus">
              <button className="dashboard-nav-item" onClick={() => navigate('/dashboard')}>
                <div className="dashboard-nav-icon-plain">
                  <img src={`${BASE}/icons/home-05.svg`} alt="Dashboard" style={{ width: 22, height: 22 }} />
                </div>
                <span className="dashboard-nav-text-plain">Dashboard</span>
              </button>
              <button className="dashboard-nav-item" onClick={() => navigate('/worklist')}>
                <div className="dashboard-nav-icon-plain">
                  <img src={`${BASE}/icons/clipboard-check.svg`} alt="Worklist" style={{ width: 22, height: 22 }} />
                </div>
                <span className="dashboard-nav-text-plain">Worklist</span>
              </button>
              <button className="dashboard-nav-item" onClick={() => navigate('/marketplace')}>
                <div className="dashboard-nav-icon-plain">
                  <img src={`${BASE}/icons/grid-01.svg`} alt="Marketplace" style={{ width: 22, height: 22 }} />
                </div>
                <span className="dashboard-nav-text-plain">Marketplace</span>
              </button>
              <button className="dashboard-nav-item" onClick={() => navigate('/favorites')}>
                <div className="dashboard-nav-icon-plain">
                  <img src={`${BASE}/icons/layers-three-02.svg`} alt="Favorites" style={{ width: 22, height: 22 }} />
                </div>
                <span className="dashboard-nav-text-plain">Favorites</span>
              </button>
            </div>
          </nav>
          <div className="dashboard-sidebar-sections">
            <div className="dashboard-sidebar-divider" />
            <div className="dashboard-sidebar-section">
              <button className="dashboard-section-header">
                <span className="dashboard-section-title">Projects</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="Expand" style={{ width: 16, height: 16, transform: 'rotate(180deg)' }} />
              </button>
              <div className="dashboard-section-list">
                <button className="dashboard-section-item" onClick={() => navigate('/projects')}>
                  <img src={`${BASE}/icons/folder-plus.svg`} alt="Create" style={{ width: 14, height: 14 }} />
                  <span className="dashboard-section-item-text">Create Project</span>
                </button>
                <button className="dashboard-section-item">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="Project" style={{ width: 14, height: 14 }} />
                  <span className="dashboard-section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="dashboard-section-item">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="Project" style={{ width: 14, height: 14 }} />
                  <span className="dashboard-section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="dashboard-section-item">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="Project" style={{ width: 14, height: 14 }} />
                  <span className="dashboard-section-item-text">Technology Reinvention ...</span>
                </button>
              </div>
            </div>
            <div className="dashboard-sidebar-divider" />
            <div className="dashboard-sidebar-section">
              <button className="dashboard-section-header">
                <span className="dashboard-section-title">Recent Chats</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="Expand" style={{ width: 16, height: 16, transform: 'rotate(180deg)' }} />
              </button>
              <div className="dashboard-section-list">
                <button className="dashboard-section-item" onClick={() => navigate('/chats')}>
                  <img src={`${BASE}/icons/message-plus-circle.svg`} alt="New Chat" style={{ width: 14, height: 14 }} />
                  <span className="dashboard-section-item-text">Start new chat</span>
                </button>
                <button className="dashboard-section-item">
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" style={{ width: 14, height: 14 }} />
                  <span className="dashboard-section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="dashboard-section-item">
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" style={{ width: 14, height: 14 }} />
                  <span className="dashboard-section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="dashboard-section-item">
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" style={{ width: 14, height: 14 }} />
                  <span className="dashboard-section-item-text">Technology Reinvention ...</span>
                </button>
              </div>
            </div>
            <div className="dashboard-sidebar-divider" />
            <div className="dashboard-sidebar-section">
              <button className="dashboard-section-header">
                <span className="dashboard-section-title">Archives</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="Expand" style={{ width: 16, height: 16, transform: 'rotate(-90deg)' }} />
              </button>
            </div>
          </div>
        </div>
        <div className="dashboard-sidebar-user">
          <div className="dashboard-user-avatar">
            <div className="dashboard-user-avatar-img" />
            <span className="dashboard-user-status" />
          </div>
          <div className="dashboard-user-info">
            <span className="dashboard-user-name">Matthew Hogger</span>
            <span className="dashboard-user-role">Solution Architect</span>
          </div>
        </div>
      </aside>
      <main className="dashboard-main">
        {children}
      </main>
    </div>
  );
}