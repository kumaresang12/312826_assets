import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useState } from 'react';
import { BASE, create_chat } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivesOpen, setArchivesOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path;

  const handleNewChat = async () => {
    try {
      const chat = await create_chat({});
      navigate(`/chat/${chat.id}`);
    } catch {
      navigate('/chat');
    }
  };

  const handleCreateProject = () => {
    navigate('/projects');
  };

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/group-2061-3.svg`} alt="Logo" style={{ width: 24, height: 24, marginRight: 14 }} />
          <span className="header-logo-text">
            <span className="header-logo-re">RE</span>
            <span className="header-logo-invention">INVENTION.AI</span>
          </span>
        </div>
        <div className="header-actions">
          <button className="header-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-btn header-btn-notification" onClick={() => {}}>
            <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" style={{ width: 20, height: 20 }} />
            <span className="notification-dot-header" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <nav className="nav-section">
            <Link to="/ai-starters" className={`nav-link ${isActive('/ai-starters') ? 'active' : ''}`}>
              <div className="icon-container">
                <img src={`${BASE}/icons/stars-01.svg`} alt="" style={{ width: 22, height: 22 }} />
              </div>
              <span>AI Starters</span>
            </Link>
            <Link to="/dashboard" className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}>
              <div className="icon-container">
                <img src={`${BASE}/icons/home-05.svg`} alt="" style={{ width: 22, height: 22 }} />
              </div>
              <span>Dashboard</span>
            </Link>
            <Link to="/worklist" className={`nav-link ${isActive('/worklist') ? 'active' : ''}`}>
              <div className="icon-container">
                <img src={`${BASE}/icons/clipboard-check.svg`} alt="" style={{ width: 22, height: 22 }} />
              </div>
              <span>Worklist</span>
            </Link>
            <Link to="/marketplace" className={`nav-link ${isActive('/marketplace') ? 'active' : ''}`}>
              <div className="icon-container">
                <img src={`${BASE}/icons/grid-01.svg`} alt="" style={{ width: 22, height: 22 }} />
              </div>
              <span>Marketplace</span>
            </Link>
            <Link to="/favorites" className={`nav-link ${isActive('/favorites') ? 'active' : ''}`}>
              <div className="icon-container">
                <img src={`${BASE}/icons/layers-three-02.svg`} alt="" style={{ width: 22, height: 22 }} />
              </div>
              <span>Favorites</span>
            </Link>
          </nav>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-scroll">
            <div className="divider" />
            <div className="collapsible-section">
              <button className="section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
                <span>Projects</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: 16, height: 16, transform: projectsOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
              </button>
              {projectsOpen && (
                <div className="section-content">
                  <div className="section-item" onClick={handleCreateProject}>
                    <div className="section-item-left">
                      <img src={`${BASE}/icons/folder-plus.svg`} alt="" style={{ width: 14, height: 14 }} />
                      <span>Create Project</span>
                    </div>
                  </div>
                  <div className="section-item" onClick={() => navigate('/projects')}>
                    <div className="section-item-left">
                      <img src={`${BASE}/icons/folder-check.svg`} alt="" style={{ width: 14, height: 14 }} />
                      <span>Technology Reinvention ...</span>
                    </div>
                  </div>
                  <div className="section-item" onClick={() => navigate('/projects')}>
                    <div className="section-item-left">
                      <img src={`${BASE}/icons/folder-check.svg`} alt="" style={{ width: 14, height: 14 }} />
                      <span>Technology Reinvention ...</span>
                    </div>
                  </div>
                  <div className="section-item" onClick={() => navigate('/projects')}>
                    <div className="section-item-left">
                      <img src={`${BASE}/icons/folder-check.svg`} alt="" style={{ width: 14, height: 14 }} />
                      <span>Technology Reinvention ...</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="divider" />
            <div className="collapsible-section">
              <button className="section-header" onClick={() => setChatsOpen(!chatsOpen)}>
                <span>Recent Chats</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: 16, height: 16, transform: chatsOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
              </button>
              {chatsOpen && (
                <div className="section-content">
                  <div className="section-item" onClick={handleNewChat}>
                    <div className="section-item-left">
                      <img src={`${BASE}/icons/message-plus-circle.svg`} alt="" style={{ width: 14, height: 14 }} />
                      <span>Start new chat</span>
                    </div>
                  </div>
                  <div className="section-item" onClick={() => navigate('/chat')}>
                    <div className="section-item-left">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="" style={{ width: 14, height: 14 }} />
                      <span>Technology Reinvention ...</span>
                    </div>
                  </div>
                  <div className="section-item" onClick={() => navigate('/chat')}>
                    <div className="section-item-left">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="" style={{ width: 14, height: 14 }} />
                      <span>Technology Reinvention ...</span>
                    </div>
                  </div>
                  <div className="section-item" onClick={() => navigate('/chat')}>
                    <div className="section-item-left">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="" style={{ width: 14, height: 14 }} />
                      <span>Technology Reinvention ...</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="divider" />
            <div className="collapsible-section">
              <button className="section-header" onClick={() => setArchivesOpen(!archivesOpen)}>
                <span>Archives</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: 16, height: 16, transform: archivesOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar">
              <div className="user-avatar-img" />
              <span className="status-dot" />
            </div>
            <div className="user-info">
              <span className="user-name">Matthew Hogger</span>
              <span className="user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="page-container">
          {children}
        </div>
        <footer className="footer">
          <span>© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}