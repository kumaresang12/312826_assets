import { Link, useLocation } from 'react-router-dom';
import { BASE } from '../api-client';

const navItems = [
  { path: '/', label: 'Dashboard', icon: 'home-05.svg' },
  { path: '/worklist', label: 'Worklist', icon: 'clipboard-check.svg' },
  { path: '/marketplace', label: 'Marketplace', icon: 'grid-01.svg' },
  { path: '/projects', label: 'Projects', icon: 'layers-three-02.svg' },
  { path: '/favorites', label: 'Favorites', icon: 'svg-28.svg' },
];

export default function Sidebar() {
  const location = useLocation();

  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <Link to="/" className="sidebar-new-chat">
          <div className="sidebar-new-chat-icon">
            <img src={`${BASE}/icons/stars-01.svg`} alt="" width={34} height={34} />
          </div>
          <span className="sidebar-new-chat-text">New Chat</span>
        </Link>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`sidebar-nav-item ${location.pathname === item.path ? 'active' : ''}`}
          >
            <div className="sidebar-nav-icon">
              <img src={`${BASE}/icons/${item.icon}`} alt="" width={22} height={22} />
            </div>
            <span className="sidebar-nav-text">{item.label}</span>
          </Link>
        ))}
      </nav>

      <div className="sidebar-sections">
        <div className="sidebar-section-divider" />
        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <span className="sidebar-section-title">Projects</span>
            <img src={`${BASE}/icons/svg-29.svg`} alt="" className="sidebar-section-toggle" width={14} height={14} />
          </div>
          <Link to="/projects/new" className="sidebar-section-item">
            <img src={`${BASE}/icons/folder-plus.svg`} alt="" width={18} height={18} />
            <span>Create Project</span>
          </Link>
          <div className="sidebar-section-item">
            <img src={`${BASE}/icons/folder-check.svg`} alt="" width={18} height={18} />
            <span>Technology Rein…</span>
          </div>
          <div className="sidebar-section-item">
            <img src={`${BASE}/icons/folder-check.svg`} alt="" width={18} height={18} />
            <span>Technology Reinve…</span>
          </div>
        </div>

        <div className="sidebar-section-divider" />
        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <span className="sidebar-section-title">Recent Chats</span>
            <img src={`${BASE}/icons/svg-29.svg`} alt="" className="sidebar-section-toggle" width={14} height={14} />
          </div>
          <div className="sidebar-section-item">
            <img src={`${BASE}/icons/message-plus-circle.svg`} alt="" width={18} height={18} />
            <span>Start new chat</span>
          </div>
          <div className="sidebar-section-item">
            <img src={`${BASE}/icons/message-circle-01.svg`} alt="" width={18} height={18} />
            <span>Technology Reinve…</span>
          </div>
          <div className="sidebar-section-item">
            <img src={`${BASE}/icons/message-circle-01.svg`} alt="" width={18} height={18} />
            <span>Technology Reinve…</span>
          </div>
        </div>

        <div className="sidebar-section-divider" />
        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <span className="sidebar-section-title">Archives</span>
            <img src={`${BASE}/icons/svg-46.svg`} alt="" className="sidebar-section-toggle" width={14} height={14} />
          </div>
        </div>
      </div>

      <div className="sidebar-user">
        <div className="sidebar-user-info">
          <div className="sidebar-user-avatar">
            <div style={{ width: 42, height: 42, borderRadius: '50%', background: 'linear-gradient(180deg, #B7A8F9 0%, #FFD2D4 100%)' }} />
          </div>
          <div className="sidebar-user-details">
            <div className="sidebar-user-name">Matthew Hogger</div>
            <div className="sidebar-user-role">Solution Architect</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
