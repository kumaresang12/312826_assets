import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [projectsOpen, setProjectsOpen] = React.useState(true);
  const [chatsOpen, setChatsOpen] = React.useState(true);
  const [archivesOpen, setArchivesOpen] = React.useState(false);

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-layout">
      <header className="topbar">
        <div className="logo-wrap">
          <img src={`${BASE}/icons/group-2061.svg`} alt="logo" className="logo-icon" />
          <span className="logo-text"><span>RE</span>INVENTION.AI</span>
        </div>
        <div className="topbar-actions">
          <button className="topbar-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" />
          </button>
          <button className="topbar-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/moon-01.svg`} alt="theme" />
          </button>
          <button className="topbar-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" />
            <span className="notification-dot"></span>
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <button className="new-chat-btn" onClick={() => navigate('/')}>
            <div className="new-chat-icon">
              <img src={`${BASE}/icons/stars-01.svg`} alt="new chat" style={{ width: 20, height: 20 }} />
            </div>
            <span className="new-chat-text">New Chat</span>
          </button>
        </div>
        <nav className="sidebar-nav">
          <button className="nav-btn" onClick={() => navigate('/dashboard')} style={{ opacity: isActive('/dashboard') ? 1 : 0.8 }}>
            <div className="nav-icon-wrap">
              <img src={`${BASE}/icons/svg.svg`} alt="dashboard" className="nav-icon" />
            </div>
            <span className="nav-text">Dashboard</span>
          </button>
          <button className="nav-btn" onClick={() => navigate('/worklist')} style={{ opacity: isActive('/worklist') ? 1 : 0.8 }}>
            <div className="nav-icon-wrap">
              <img src={`${BASE}/icons/svg-1.svg`} alt="worklist" className="nav-icon" />
            </div>
            <span className="nav-text">Worklist</span>
          </button>
          <button className="nav-btn" onClick={() => navigate('/marketplace')} style={{ opacity: isActive('/marketplace') ? 1 : 0.8 }}>
            <div className="nav-icon-wrap">
              <img src={`${BASE}/icons/svg-2.svg`} alt="marketplace" className="nav-icon" />
            </div>
            <span className="nav-text">Marketplace</span>
          </button>
          <button className="nav-btn" onClick={() => navigate('/projects')} style={{ opacity: isActive('/projects') ? 1 : 0.8 }}>
            <div className="nav-icon-wrap">
              <img src={`${BASE}/icons/svg-3.svg`} alt="projects" className="nav-icon" />
            </div>
            <span className="nav-text">Projects</span>
          </button>
          <button className="nav-btn" onClick={() => navigate('/favorites')} style={{ opacity: isActive('/favorites') ? 1 : 0.8 }}>
            <div className="nav-icon-wrap">
              <img src={`${BASE}/icons/bookmark.svg`} alt="favorites" className="nav-icon" />
            </div>
            <span className="nav-text">Favorites</span>
          </button>
        </nav>
        <div className="sidebar-margin">
          <div className="sidebar-container">
            <div className="divider-wrap"><div className="divider"></div></div>
            <div className="section-container">
              <button className="section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
                <span className="section-title">Projects</span>
                <img src={`${BASE}/icons/svg-4.svg`} alt="expand" className="section-chevron" style={{ transform: projectsOpen ? 'rotate(180deg)' : 'rotate(0)' }} />
              </button>
              {projectsOpen && (
                <div className="section-list">
                  <button className="section-item" onClick={() => {}}>
                    <img src={`${BASE}/icons/svg-5.svg`} alt="create" className="section-item-icon" />
                    <span className="section-item-text">Create Project</span>
                  </button>
                  <button className="section-item" onClick={() => navigate('/projects/1')}>
                    <img src={`${BASE}/icons/svg-6.svg`} alt="project" className="section-item-icon" />
                    <span className="section-item-text">Technology Reinv…</span>
                    <img src={`${BASE}/icons/svg-7.svg`} alt="expand" className="section-item-chevron" />
                  </button>
                  <button className="section-item" onClick={() => navigate('/projects/2')}>
                    <img src={`${BASE}/icons/svg-6.svg`} alt="project" className="section-item-icon" />
                    <span className="section-item-text">Technology Reinventi…</span>
                  </button>
                  <button className="section-item" onClick={() => navigate('/projects/3')}>
                    <img src={`${BASE}/icons/svg-6.svg`} alt="project" className="section-item-icon" />
                    <span className="section-item-text">Technology Reinventi…</span>
                  </button>
                </div>
              )}
            </div>
            <div className="divider-wrap"><div className="divider"></div></div>
            <div className="section-container">
              <button className="section-header" onClick={() => setChatsOpen(!chatsOpen)}>
                <span className="section-title">Recent Chats</span>
                <img src={`${BASE}/icons/svg-4.svg`} alt="expand" className="section-chevron" style={{ transform: chatsOpen ? 'rotate(180deg)' : 'rotate(0)' }} />
              </button>
              {chatsOpen && (
                <div className="section-list">
                  <button className="section-item" onClick={() => {}}>
                    <img src={`${BASE}/icons/svg-11.svg`} alt="new chat" className="section-item-icon" />
                    <span className="section-item-text">Start new chat</span>
                  </button>
                  <button className="section-item" onClick={() => navigate('/chat/1')}>
                    <img src={`${BASE}/icons/svg-12.svg`} alt="chat" className="section-item-icon" />
                    <span className="section-item-text">Technology Reinventi…</span>
                  </button>
                  <button className="section-item" onClick={() => navigate('/chat/2')}>
                    <img src={`${BASE}/icons/svg-12.svg`} alt="chat" className="section-item-icon" />
                    <span className="section-item-text">Technology Reinventi…</span>
                  </button>
                  <button className="section-item" onClick={() => navigate('/chat/3')}>
                    <img src={`${BASE}/icons/svg-12.svg`} alt="chat" className="section-item-icon" />
                    <span className="section-item-text">Technology Reinventi…</span>
                  </button>
                </div>
              )}
            </div>
            <div className="divider-wrap"><div className="divider"></div></div>
            <div className="section-container">
              <button className="archives-btn" onClick={() => setArchivesOpen(!archivesOpen)}>
                <span className="archives-text">Archives</span>
                <img src={`${BASE}/icons/svg-15.svg`} alt="expand" className="archives-chevron" style={{ transform: archivesOpen ? 'rotate(90deg)' : 'rotate(0)' }} />
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="user-profile">
            <div className="user-avatar-wrap">
              <div className="user-avatar">
                <div style={{ width: '100%', height: '100%', background: 'var(--color-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 500, color: 'var(--color-surface)' }}>MH</div>
              </div>
              <div className="user-status"></div>
            </div>
            <div className="user-info">
              <span className="user-name">Matthew Hogger</span>
              <span className="user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-area">
        <div className="main-content">
          {children}
        </div>
      </main>
    </div>
  );
}