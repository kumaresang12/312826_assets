import React, { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { BASE, create_chat } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(false);
  const [creatingChat, setCreatingChat] = useState(false);

  const handleNewChat = async () => {
    if (creatingChat) return;
    setCreatingChat(true);
    try {
      const chat = await create_chat({ title: 'New Chat' });
      navigate(`/chat/${chat.id}`);
    } catch {
      setCreatingChat(false);
    }
  };

  const isAIStartersActive = location.pathname === '/dashboard';
  const isWorklistActive = location.pathname.startsWith('/worklist');
  const isMarketplaceActive = location.pathname.startsWith('/marketplace');
  const isFavoritesActive = location.pathname.startsWith('/favorites');

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/group-2061-3.svg`} alt="Logo" style={{ width: '24px', height: '24px' }} />
          <div className="header-logo-text">
            <span className="header-logo-text-re">RE</span>
            <span className="header-logo-text-invention">INVENTION.AI</span>
          </div>
        </div>
        <div className="header-actions">
          <button className="header-action-btn" type="button">
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" style={{ width: '20px', height: '20px' }} />
          </button>
          <button className="header-action-btn" type="button">
            <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" style={{ width: '20px', height: '20px' }} />
          </button>
          <button className="header-action-btn" type="button">
            <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" style={{ width: '20px', height: '20px' }} />
            <span className="notification-badge" />
          </button>
        </div>
      </header>

      <aside className="sidebar">
        <div className="sidebar-new-chat">
          <NavLink to="/dashboard" className="new-chat-btn">
            <div className="new-chat-avatar">
              <img src={`${BASE}/icons/stars-01.svg`} alt="AI" style={{ width: '22px', height: '22px', filter: 'brightness(0) invert(1)' }} />
            </div>
            <span className="new-chat-text">AI Starters</span>
          </NavLink>
        </div>

        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className="nav-item">
            <div className={`nav-item-icon ${isAIStartersActive ? '' : ''}`}>
              <img src={`${BASE}/icons/home-05.svg`} alt="Dashboard" style={{ width: '22px', height: '22px' }} />
            </div>
            <span className={`nav-item-text ${isAIStartersActive ? '' : ''}`}>Dashboard</span>
          </NavLink>
          <NavLink to="/worklist" className="nav-item">
            <div className={`nav-item-icon ${isWorklistActive ? '' : ''}`}>
              <img src={`${BASE}/icons/clipboard-check.svg`} alt="Worklist" style={{ width: '22px', height: '22px' }} />
            </div>
            <span className={`nav-item-text ${isWorklistActive ? '' : ''}`}>Worklist</span>
          </NavLink>
          <NavLink to="/marketplace" className="nav-item">
            <div className={`nav-item-icon ${isMarketplaceActive ? '' : ''}`}>
              <img src={`${BASE}/icons/grid-01.svg`} alt="Marketplace" style={{ width: '22px', height: '22px' }} />
            </div>
            <span className={`nav-item-text ${isMarketplaceActive ? '' : ''}`}>Marketplace</span>
          </NavLink>
          <NavLink to="/favorites" className="nav-item">
            <div className={`nav-item-icon ${isFavoritesActive ? '' : ''}`}>
              <img src={`${BASE}/icons/layers-three-02.svg`} alt="Favorites" style={{ width: '22px', height: '22px' }} />
            </div>
            <span className={`nav-item-text ${isFavoritesActive ? '' : ''}`}>Favorites</span>
          </NavLink>
        </nav>

        <div className="sidebar-middle">
          <div className="sidebar-middle-content">
            <div className="sidebar-divider">
              <div className="sidebar-divider-line" />
            </div>
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
                <span className="sidebar-section-title">Projects</span>
                <img
                  src={`${BASE}/icons/chevron-down.svg`}
                  alt="Toggle"
                  className={`sidebar-section-chevron ${!projectsExpanded ? 'collapsed' : ''}`}
                  style={{ width: '16px', height: '16px', transform: projectsExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
                />
              </button>
              {projectsExpanded && (
                <div className="sidebar-section-list">
                  <button className="sidebar-section-item" onClick={() => navigate('/projects')}>
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/folder-plus.svg`} alt="Create" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Create Project</span>
                    </div>
                  </button>
                  <button className="sidebar-section-item" onClick={() => navigate('/projects/1')}>
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/folder-check.svg`} alt="Project" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                    </div>
                  </button>
                  <button className="sidebar-section-item" onClick={() => navigate('/projects/2')}>
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/folder-check.svg`} alt="Project" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                    </div>
                  </button>
                  <button className="sidebar-section-item" onClick={() => navigate('/projects/3')}>
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/folder-check.svg`} alt="Project" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                    </div>
                  </button>
                </div>
              )}
            </div>
            <div className="sidebar-divider">
              <div className="sidebar-divider-line" />
            </div>
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
                <span className="sidebar-section-title">Recent Chats</span>
                <img
                  src={`${BASE}/icons/chevron-down.svg`}
                  alt="Toggle"
                  className={`sidebar-section-chevron ${!chatsExpanded ? 'collapsed' : ''}`}
                  style={{ width: '16px', height: '16px', transform: chatsExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
                />
              </button>
              {chatsExpanded && (
                <div className="sidebar-section-list">
                  <button className="sidebar-section-item" onClick={handleNewChat} disabled={creatingChat}>
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/message-plus-circle.svg`} alt="New" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Start new chat</span>
                    </div>
                  </button>
                  <button className="sidebar-section-item" onClick={() => navigate('/chat/1')}>
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                    </div>
                  </button>
                  <button className="sidebar-section-item" onClick={() => navigate('/chat/2')}>
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                    </div>
                  </button>
                  <button className="sidebar-section-item" onClick={() => navigate('/chat/3')}>
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                    </div>
                  </button>
                </div>
              )}
            </div>
            <div className="sidebar-divider">
              <div className="sidebar-divider-line" />
            </div>
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setArchivesExpanded(!archivesExpanded)}>
                <span className="sidebar-section-title">Archives</span>
                <img
                  src={`${BASE}/icons/chevron-down.svg`}
                  alt="Toggle"
                  className="sidebar-section-chevron"
                  style={{ width: '16px', height: '16px', transform: archivesExpanded ? 'rotate(180deg)' : 'rotate(-90deg)' }}
                />
              </button>
            </div>
          </div>
        </div>

        <div className="sidebar-user">
          <div className="sidebar-user-content">
            <div className="sidebar-user-avatar-container">
              <div className="sidebar-user-avatar">
                <div style={{ width: '34px', height: '34px', background: 'linear-gradient(180deg, #B7A8F9 0%, #FFD2D4 100%)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '12px', fontWeight: 500 }}>MH</div>
              </div>
              <span className="sidebar-user-status" />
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
      </main>
    </div>
  );
}