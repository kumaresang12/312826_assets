import { Link, useLocation } from 'react-router-dom';
import { BASE } from '../api-client';

export default function Sidebar() {
  const location = useLocation();
  
  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: 'svg-24.svg' },
    { path: '/worklist', label: 'Worklist', icon: 'svg-25.svg' },
    { path: '/marketplace', label: 'Marketplace', icon: 'svg-26.svg' },
    { path: '/projects', label: 'Projects', icon: 'svg-27.svg' },
    { path: '/favorites', label: 'Favorites', icon: 'svg-28.svg' },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-new-chat">
        <Link to="/" className="new-chat-btn">
          <div className="new-chat-icon">
            <img src={`${BASE}/icons/stars-01.svg`} width="34" height="34" alt="AI" />
          </div>
          <span>New Chat</span>
        </Link>
      </div>
      
      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
          >
            <div className="nav-icon">
              <img src={`${BASE}/icons/${item.icon}`} width="22" height="22" alt={item.label} />
            </div>
            <span className="nav-label">{item.label}</span>
          </Link>
        ))}
      </nav>
      
      <div className="sidebar-section">
        <div className="sidebar-divider" />
        
        <div className="sidebar-section-header">
          <span>Projects</span>
          <img src={`${BASE}/icons/svg-29.svg`} width="14" height="14" alt="Expand" />
        </div>
        
        <div className="sidebar-menu-item">
          <img src={`${BASE}/icons/svg-30.svg`} width="18" height="18" alt="Create" />
          <span>Create Project</span>
        </div>
        <div className="sidebar-menu-item">
          <img src={`${BASE}/icons/svg-31.svg`} width="18" height="18" alt="Project" />
          <span>Technology Rein…</span>
        </div>
        <div className="sidebar-menu-item">
          <img src={`${BASE}/icons/svg-34.svg`} width="18" height="18" alt="Project" />
          <span>Technology Reinve…</span>
        </div>
        
        <div className="sidebar-divider" />
        
        <div className="sidebar-section-header">
          <span>Recent Chats</span>
          <img src={`${BASE}/icons/svg-29.svg`} width="14" height="14" alt="Expand" />
        </div>
        
        <div className="sidebar-menu-item">
          <img src={`${BASE}/icons/svg-39.svg`} width="18" height="18" alt="New chat" />
          <span>Start new chat</span>
        </div>
        <div className="sidebar-menu-item">
          <img src={`${BASE}/icons/svg-40.svg`} width="18" height="18" alt="Chat" />
          <span>Technology Reinve…</span>
        </div>
        
        <div className="sidebar-divider" />
        
        <div className="sidebar-section-header">
          <span>Archives</span>
          <img src={`${BASE}/icons/svg-46.svg`} width="14" height="14" alt="Expand" />
        </div>
      </div>
      
      <div className="sidebar-user">
        <div className="user-profile">
          <div className="user-avatar">MH</div>
          <div className="user-info">
            <span className="user-name">Matthew Hogger</span>
            <span className="user-role">Solution Architect</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
