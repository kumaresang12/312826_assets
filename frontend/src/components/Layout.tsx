import { NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { BASE, create_chat } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);

  const handleNewChat = async () => {
    try {
      const chat = await create_chat({ title: 'New Chat' });
      navigate(`/chat/${chat.id}`);
    } catch (e) {
      console.error('Failed to create chat:', e);
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <div className="sidebar-logo">
            <div className="logo-icon"></div>
            <span className="logo-text">
              <span>RE</span><span>INVENTION.AI</span>
            </span>
          </div>
        </div>
        <div className="topbar-right">
          <button className="topbar-icon-btn">
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" />
          </button>
          <button className="topbar-icon-btn">
            <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" />
          </button>
          <button className="topbar-icon-btn notification-btn">
            <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" />
            <span className="notification-dot"></span>
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <nav className="sidebar-nav">
          <NavLink to="/" className={({ isActive }) => `nav-item ai-starters ${isActive ? 'active' : ''}`}>
            <span className="nav-icon">
              <img src={`${BASE}/icons/stars-01.svg`} alt="AI Starters" style={{ width: 22, height: 22, filter: 'brightness(0) invert(1)' }} />
            </span>
            <span>AI Starters</span>
          </NavLink>
          <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon">
              <img src={`${BASE}/icons/home-05.svg`} alt="Dashboard" />
            </span>
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/worklist" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon">
              <img src={`${BASE}/icons/clipboard-check.svg`} alt="Worklist" />
            </span>
            <span>Worklist</span>
          </NavLink>
          <NavLink to="/marketplace" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon">
              <img src={`${BASE}/icons/grid-01.svg`} alt="Marketplace" />
            </span>
            <span>Marketplace</span>
          </NavLink>
          <NavLink to="/favorites" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon">
              <img src={`${BASE}/icons/layers-three-02.svg`} alt="Favorites" />
            </span>
            <span>Favorites</span>
          </NavLink>
        </nav>
        <div className="sidebar-section">
          <div className="sidebar-divider"></div>
          <div className="sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
            <span className="sidebar-section-title">Projects</span>
            <img 
              src={`${BASE}/icons/chevron-down.svg`} 
              alt="Toggle" 
              className="sidebar-section-chevron"
              style={{ transform: projectsExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
            />
          </div>
          {projectsExpanded && (
            <div className="sidebar-section-items">
              <div className="sidebar-item" onClick={() => navigate('/projects')}>
                <img src={`${BASE}/icons/folder-plus.svg`} alt="Create" className="sidebar-item-icon" />
                <span>Create Project</span>
              </div>
              <div className="sidebar-item">
                <img src={`${BASE}/icons/folder-check.svg`} alt="Project" className="sidebar-item-icon" />
                <span>Technology Reinvention ...</span>
              </div>
              <div className="sidebar-item">
                <img src={`${BASE}/icons/folder-check.svg`} alt="Project" className="sidebar-item-icon" />
                <span>Technology Reinvention ...</span>
              </div>
              <div className="sidebar-item">
                <img src={`${BASE}/icons/folder-check.svg`} alt="Project" className="sidebar-item-icon" />
                <span>Technology Reinvention ...</span>
              </div>
            </div>
          )}
        </div>
        <div className="sidebar-section">
          <div className="sidebar-divider"></div>
          <div className="sidebar-section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
            <span className="sidebar-section-title">Recent Chats</span>
            <img 
              src={`${BASE}/icons/chevron-down.svg`} 
              alt="Toggle" 
              className="sidebar-section-chevron"
              style={{ transform: chatsExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
            />
          </div>
          {chatsExpanded && (
            <div className="sidebar-section-items">
              <div className="sidebar-item" onClick={handleNewChat}>
                <img src={`${BASE}/icons/message-plus-circle.svg`} alt="New Chat" className="sidebar-item-icon" />
                <span>Start new chat</span>
              </div>
              <div className="sidebar-item">
                <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" className="sidebar-item-icon" />
                <span>Technology Reinvention ...</span>
              </div>
              <div className="sidebar-item">
                <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" className="sidebar-item-icon" />
                <span>Technology Reinvention ...</span>
              </div>
              <div className="sidebar-item">
                <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" className="sidebar-item-icon" />
                <span>Technology Reinvention ...</span>
              </div>
            </div>
          )}
          <div className="sidebar-divider"></div>
          <div className="sidebar-section-header">
            <span className="sidebar-section-title">Archives</span>
            <img 
              src={`${BASE}/icons/chevron-down.svg`} 
              alt="Toggle" 
              className="sidebar-section-chevron"
              style={{ transform: 'rotate(-90deg)' }}
            />
          </div>
        </div>
        <div className="sidebar-user">
          <div className="user-avatar"></div>
          <div className="user-info">
            <span className="user-name">Matthew Hogger</span>
            <span className="user-role">Solution Architect</span>
          </div>
        </div>
      </aside>
      <div className="main-area">
        <main className="page-content">
          {children}
        </main>
      </div>
      <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
    </div>
  );
}