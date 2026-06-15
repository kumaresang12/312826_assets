import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const [projectsOpen, setProjectsOpen] = React.useState(true);
  const [chatsOpen, setChatsOpen] = React.useState(true);
  const [archivesOpen, setArchivesOpen] = React.useState(false);

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo" onClick={() => navigate('/')}>
          <img src={`${BASE}/icons/group-2061-3.svg`} alt="Logo" className="header-logo-icon" />
          <span className="header-logo-text"><strong>RE</strong>INVENTION.AI</span>
        </div>
        <div className="header-actions">
          <button className="header-action-btn">
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" />
            <span className="notification-dot" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <button className="sidebar-ai-btn" onClick={() => navigate('/')}>
            <img src={`${BASE}/icons/stars-01.svg`} alt="AI Starters" style={{ filter: 'brightness(0) invert(1)' }} />
          </button>
          <nav className="sidebar-nav">
            <NavLink to="/" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
              <img src={`${BASE}/icons/home-05.svg`} alt="Dashboard" />
            </NavLink>
            <NavLink to="/worklist" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
              <img src={`${BASE}/icons/clipboard-check.svg`} alt="Worklist" />
            </NavLink>
            <NavLink to="/marketplace" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
              <img src={`${BASE}/icons/grid-01.svg`} alt="Marketplace" />
            </NavLink>
            <NavLink to="/favorites" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
              <img src={`${BASE}/icons/layers-three-02.svg`} alt="Favorites" />
            </NavLink>
          </nav>
          <div className="sidebar-nav-labels">
            <span style={{ fontFamily: 'var(--font-family-graphik)', fontSize: '14px', fontWeight: 500, letterSpacing: '-0.42px', color: 'var(--color-accent)' }}>AI Starters</span>
            <span style={{ fontFamily: 'var(--font-family-graphik)', fontSize: '14px', fontWeight: 400, letterSpacing: '-0.42px', color: 'var(--color-gray)' }}>Dashboard</span>
            <span style={{ fontFamily: 'var(--font-family-graphik)', fontSize: '14px', fontWeight: 400, letterSpacing: '-0.42px', color: 'var(--color-gray)' }}>Worklist</span>
            <span style={{ fontFamily: 'var(--font-family-graphik)', fontSize: '14px', fontWeight: 400, letterSpacing: '-0.42px', color: 'var(--color-gray)' }}>Marketplace</span>
            <span style={{ fontFamily: 'var(--font-family-graphik)', fontSize: '14px', fontWeight: 400, letterSpacing: '-0.42px', color: 'var(--color-gray)' }}>Favorites</span>
          </div>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-middle-inner">
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
                <span>Projects</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="Toggle" style={{ transform: projectsOpen ? 'rotate(180deg)' : 'rotate(0deg)' }} />
              </button>
              {projectsOpen && (
                <div className="sidebar-section-list">
                  <button className="sidebar-section-item" onClick={() => navigate('/projects')}>
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/folder-plus.svg`} alt="Create" />
                      <span>Create Project</span>
                    </div>
                  </button>
                  <button className="sidebar-section-item">
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/folder-check.svg`} alt="Project" />
                      <span>Technology Reinvention ...</span>
                    </div>
                  </button>
                  <button className="sidebar-section-item">
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/folder-check.svg`} alt="Project" />
                      <span>Technology Reinvention ...</span>
                    </div>
                  </button>
                  <button className="sidebar-section-item">
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/folder-check.svg`} alt="Project" />
                      <span>Technology Reinvention ...</span>
                    </div>
                  </button>
                </div>
              )}
            </div>
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)}>
                <span>Recent Chats</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="Toggle" style={{ transform: chatsOpen ? 'rotate(0deg)' : 'rotate(180deg)' }} />
              </button>
              {chatsOpen && (
                <div className="sidebar-section-list">
                  <button className="sidebar-section-item" onClick={() => navigate('/chat')}>
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/message-plus-circle.svg`} alt="New Chat" />
                      <span>Start new chat</span>
                    </div>
                  </button>
                  <button className="sidebar-section-item">
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" />
                      <span>Technology Reinvention ...</span>
                    </div>
                  </button>
                  <button className="sidebar-section-item">
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" />
                      <span>Technology Reinvention ...</span>
                    </div>
                  </button>
                  <button className="sidebar-section-item">
                    <div className="sidebar-section-item-content">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" />
                      <span>Technology Reinvention ...</span>
                    </div>
                  </button>
                </div>
              )}
            </div>
            <div className="sidebar-archives">
              <button className="sidebar-archives-header" onClick={() => setArchivesOpen(!archivesOpen)}>
                <span>Archives</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="Toggle" style={{ transform: 'rotate(-90deg)' }} />
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-inner">
            <div className="sidebar-user-avatar">
              <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'linear-gradient(180deg, #B7A8F9 0%, #FFD2D4 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 500, color: '#1D163D' }}>MH</div>
              <span className="status-dot" />
            </div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">Matthew Hogger</div>
              <div className="sidebar-user-role">Solution Architect</div>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        {children}
        <footer className="footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}