import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo" onClick={() => navigate('/worklist')}>
          <img src={`${BASE}/icons/group-2061-4.svg`} alt="Logo" style={{ width: 24, height: 24 }} />
          <span className="logo-text">
            <span>RE</span><span>INVENTION.AI</span>
          </span>
        </div>
        <div className="header-actions">
          <button className="header-btn" aria-label="Search">
            <img src={`${BASE}/icons/svg-84.svg`} alt="Search" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-btn" aria-label="Theme">
            <img src={`${BASE}/icons/svg-28.svg`} alt="Theme" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-btn" aria-label="Notifications">
            <img src={`${BASE}/icons/svg-86.svg`} alt="Notifications" style={{ width: 20, height: 20 }} />
          </button>
        </div>
      </header>
      <div className="main-wrapper">
        <div className="background-overlay" />
        <aside className="sidebar">
          <div className="sidebar-top">
            <div className="sidebar-header">
              <button className="new-chat-btn" onClick={() => navigate('/chats/new')}>
                <div className="new-chat-icon">
                  <div className="ai-starter-placeholder" />
                </div>
                <span className="new-chat-text">New Chat</span>
              </button>
            </div>
            <nav className="sidebar-nav">
              <button className="nav-item" onClick={() => navigate('/dashboard')}>
                <div className="nav-icon">
                  <img src={`${BASE}/icons/svg-90.svg`} alt="Dashboard" style={{ width: 22, height: 22 }} />
                </div>
                <span className="nav-text">Dashboard</span>
              </button>
              <button className="nav-item" onClick={() => navigate('/worklist')}>
                <div className={`nav-icon ${isActive('/worklist') ? 'active' : ''}`}>
                  <img src={`${BASE}/icons/svg-91.svg`} alt="Worklist" style={{ width: 22, height: 22 }} />
                </div>
                <span className={`nav-text ${isActive('/worklist') ? 'active' : ''}`}>Worklist</span>
              </button>
              <button className="nav-item" onClick={() => navigate('/marketplace')}>
                <div className="nav-icon">
                  <img src={`${BASE}/icons/svg-92.svg`} alt="Marketplace" style={{ width: 22, height: 22 }} />
                </div>
                <span className="nav-text">Marketplace</span>
              </button>
              <button className="nav-item" onClick={() => navigate('/projects')}>
                <div className="nav-icon">
                  <img src={`${BASE}/icons/svg-6.svg`} alt="Projects" style={{ width: 22, height: 22 }} />
                </div>
                <span className="nav-text">Projects</span>
              </button>
              <button className="nav-item" onClick={() => navigate('/favorites')}>
                <div className="nav-icon">
                  <img src={`${BASE}/icons/svg-7.svg`} alt="Favorites" style={{ width: 22, height: 22 }} />
                </div>
                <span className="nav-text">Favorites</span>
              </button>
            </nav>
          </div>
          <div className="sidebar-middle">
            <SidebarSections />
          </div>
          <div className="sidebar-bottom">
            <UserProfile />
          </div>
        </aside>
        <main className="main-content">
          {children}
        </main>
      </div>
    </div>
  );
};

const SidebarSections: React.FC = () => {
  const [openSections, setOpenSections] = React.useState<Record<string, boolean>>({
    projects: true,
    recentChats: true,
    archives: false,
  });

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const projects = [
    { id: '1', name: 'Technology Rein…', hasExpand: true },
    { id: '2', name: 'Technology Reinve…' },
    { id: '3', name: 'Technology Reinve…' },
  ];

  const chats = [
    { id: '1', name: 'Technology Reinve…' },
    { id: '2', name: 'Technology Reinve…' },
    { id: '3', name: 'Technology Reinve…' },
  ];

  return (
    <div className="sidebar-section">
      <div className="section-divider">
        <div className="divider-line" />
      </div>
      <div className="section-content">
        <button className="section-header" onClick={() => toggleSection('projects')}>
          <span className="section-title">Projects</span>
          <img
            src={`${BASE}/icons/svg-8.svg`}
            alt="Toggle"
            className={`section-toggle ${!openSections.projects ? 'collapsed' : ''}`}
            style={{ width: 14, height: 14 }}
          />
        </button>
        {openSections.projects && (
          <div className="section-list">
            <button className="section-list-item">
              <div className="list-item-content">
                <img src={`${BASE}/icons/svg-9.svg`} alt="Create" className="list-item-icon" style={{ width: 18, height: 18 }} />
                <span className="list-item-text">Create Project</span>
              </div>
            </button>
            <button className="section-list-item">
              <div className="list-item-content">
                <img src={`${BASE}/icons/svg-10.svg`} alt="Project" className="list-item-icon" style={{ width: 18, height: 18 }} />
                <span className="list-item-text">{projects[0].name}</span>
              </div>
              <div className="list-item-actions">
                <img src={`${BASE}/icons/svg-11.svg`} alt="Expand" className="expand-icon" style={{ width: 14, height: 14 }} />
              </div>
            </button>
            <button className="section-list-item">
              <div className="list-item-content">
                <img src={`${BASE}/icons/svg-13.svg`} alt="Project" className="list-item-icon" style={{ width: 18, height: 18 }} />
                <span className="list-item-text">{projects[1].name}</span>
              </div>
            </button>
            <button className="section-list-item">
              <div className="list-item-content">
                <img src={`${BASE}/icons/svg-15.svg`} alt="Project" className="list-item-icon" style={{ width: 18, height: 18 }} />
                <span className="list-item-text">{projects[2].name}</span>
              </div>
            </button>
          </div>
        )}
      </div>
      <div className="section-divider">
        <div className="divider-line" />
      </div>
      <div className="section-content">
        <button className="section-header" onClick={() => toggleSection('recentChats')}>
          <span className="section-title">Recent Chats</span>
          <img
            src={`${BASE}/icons/svg-8.svg`}
            alt="Toggle"
            className={`section-toggle ${!openSections.recentChats ? 'collapsed' : ''}`}
            style={{ width: 14, height: 14 }}
          />
        </button>
        {openSections.recentChats && (
          <div className="section-list">
            <button className="section-list-item">
              <div className="list-item-content">
                <img src={`${BASE}/icons/svg-18.svg`} alt="New Chat" className="list-item-icon" style={{ width: 18, height: 18 }} />
                <span className="list-item-text">Start new chat</span>
              </div>
            </button>
            <button className="section-list-item">
              <div className="list-item-content">
                <img src={`${BASE}/icons/svg-19.svg`} alt="Chat" className="list-item-icon" style={{ width: 18, height: 18 }} />
                <span className="list-item-text">{chats[0].name}</span>
              </div>
            </button>
            <button className="section-list-item">
              <div className="list-item-content">
                <img src={`${BASE}/icons/svg-21.svg`} alt="Chat" className="list-item-icon" style={{ width: 18, height: 18 }} />
                <span className="list-item-text">{chats[1].name}</span>
              </div>
            </button>
            <button className="section-list-item">
              <div className="list-item-content">
                <img src={`${BASE}/icons/svg-23.svg`} alt="Chat" className="list-item-icon" style={{ width: 18, height: 18 }} />
                <span className="list-item-text">{chats[2].name}</span>
              </div>
            </button>
          </div>
        )}
      </div>
      <div className="section-divider">
        <div className="divider-line" />
      </div>
      <div className="section-content">
        <button className="section-header" onClick={() => toggleSection('archives')}>
          <span className="section-title">Archives</span>
          <img
            src={`${BASE}/icons/svg-25.svg`}
            alt="Toggle"
            className={`section-toggle ${!openSections.archives ? 'collapsed' : ''}`}
            style={{ width: 14, height: 14 }}
          />
        </button>
      </div>
    </div>
  );
};

const UserProfile: React.FC = () => {
  return (
    <div className="user-profile">
      <div className="avatar-container">
        <div className="avatar">
          <div style={{ width: 42, height: 42, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 16, fontWeight: 500 }}>
            MH
          </div>
        </div>
        <div className="status-indicator" />
      </div>
      <div className="user-info">
        <span className="user-name">Matthew Hogger</span>
        <span className="user-role">Solution Architect</span>
      </div>
    </div>
  );
};

export default Layout;