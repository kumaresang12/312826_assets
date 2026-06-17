import { NavLink, useLocation } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'AI Starters', icon: 'stars-01.svg', isAiStarters: true },
    { path: '/dashboard', label: 'Dashboard', icon: 'home-05.svg' },
    { path: '/worklist', label: 'Worklist', icon: 'clipboard-check.svg' },
    { path: '/marketplace', label: 'Marketplace', icon: 'grid-01.svg' },
    { path: '/favorites', label: 'Favorites', icon: 'layers-three-02.svg' }
  ];

  const projectItems = [
    { label: 'Create Project', icon: 'folder-plus.svg' },
    { label: 'Technology Reinvention ...', icon: 'folder-check.svg' },
    { label: 'Technology Reinvention ...', icon: 'folder-check.svg' },
    { label: 'Technology Reinvention ...', icon: 'folder-check.svg' }
  ];

  const chatItems = [
    { label: 'Start new chat', icon: 'message-plus-circle.svg' },
    { label: 'Technology Reinvention ...', icon: 'message-circle-01.svg' },
    { label: 'Technology Reinvention ...', icon: 'message-circle-01.svg' },
    { label: 'Technology Reinvention ...', icon: 'message-circle-01.svg' }
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo-icon" />
          <span className="sidebar-title">
            <span>RE</span><span>INVENTION.AI</span>
          </span>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `nav-item ${isActive || (item.path === '/' && location.pathname === '/') ? 'active' : ''}`
              }
            >
              <div className={`nav-item-icon ${item.isAiStarters ? 'ai-starters' : ''}`}>
                <img
                  src={`${BASE}/icons/${item.icon}`}
                  alt={item.label}
                  style={{ width: item.isAiStarters ? '22px' : '22px', height: item.isAiStarters ? '22px' : '22px' }}
                />
              </div>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-section">
          <div className="sidebar-divider" />
          <div className="sidebar-section-header">
            <span className="sidebar-section-title">Projects</span>
            <img
              src={`${BASE}/icons/chevron-down.svg`}
              alt="expand"
              className="sidebar-section-chevron"
              style={{ transform: 'rotate(180deg)' }}
            />
          </div>
          <div className="sidebar-section-items">
            {projectItems.map((item, idx) => (
              <div key={idx} className="sidebar-section-item">
                <img
                  src={`${BASE}/icons/${item.icon}`}
                  alt={item.label}
                  className="sidebar-section-item-icon"
                />
                <span className="sidebar-section-item-text">{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="sidebar-section">
          <div className="sidebar-divider" />
          <div className="sidebar-section-header">
            <span className="sidebar-section-title">Recent Chats</span>
            <img
              src={`${BASE}/icons/chevron-down.svg`}
              alt="expand"
              className="sidebar-section-chevron"
              style={{ transform: 'rotate(180deg)' }}
            />
          </div>
          <div className="sidebar-section-items">
            {chatItems.map((item, idx) => (
              <div key={idx} className="sidebar-section-item">
                <img
                  src={`${BASE}/icons/${item.icon}`}
                  alt={item.label}
                  className="sidebar-section-item-icon"
                />
                <span className="sidebar-section-item-text">{item.label}</span>
              </div>
            ))}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section-header">
            <span className="sidebar-section-title">Archives</span>
            <img
              src={`${BASE}/icons/chevron-down.svg`}
              alt="expand"
              className="sidebar-section-chevron"
              style={{ transform: 'rotate(-90deg)' }}
            />
          </div>
        </div>

        <div className="sidebar-user">
          <div className="sidebar-user-avatar" />
          <div className="sidebar-user-info">
            <span className="sidebar-user-name">Matthew Hogger</span>
            <span className="sidebar-user-role">Solution Architect</span>
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div />
          <div className="topbar-actions">
            <button className="topbar-icon-btn">
              <img src={`${BASE}/icons/search-lg.svg`} alt="Search" />
            </button>
            <button className="topbar-icon-btn">
              <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" />
            </button>
            <button className="topbar-icon-btn">
              <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" />
              <span className="notification-dot" />
            </button>
          </div>
        </header>
        <main className="page-content">
          {children}
        </main>
      </div>
    </div>
  );
}