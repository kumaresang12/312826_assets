import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <div className="header-logo-circle">
            <div className="header-logo-circle-outer"></div>
            <div className="header-logo-circle-inner"></div>
          </div>
          <span className="header-logo-text"><span>RE</span><span>INVENTION.AI</span></span>
        </div>
        <div className="header-actions">
          <button className="header-action-btn" title="Search">
            <img src="/icons/search-lg.svg" alt="search" style={{width:'20px',height:'20px'}} />
          </button>
          <button className="header-action-btn" title="Theme">
            <img src="/icons/moon-01.svg" alt="theme" style={{width:'20px',height:'20px'}} />
          </button>
          <button className="header-action-btn" title="Notifications">
            <img src="/icons/bell-01.svg" alt="notifications" style={{width:'20px',height:'20px'}} />
            <span className="header-notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <div className="sidebar-nav-icons">
              <button className={`sidebar-nav-icon-btn ${isActive('/dashboard') ? 'active' : ''}`} onClick={() => navigate('/dashboard')} title="AI Starters">
                <img src="/icons/stars-01.svg" alt="AI Starters" style={{width:'22px',height:'22px',filter:isActive('/dashboard')?'brightness(0) invert(1)':'none'}} />
              </button>
            </div>
            <div className="sidebar-menu-icons">
              <img src="/icons/home-05.svg" alt="Dashboard" className="sidebar-menu-icon" onClick={() => navigate('/dashboard')} style={{cursor:'pointer'}} />
              <img src="/icons/clipboard-check.svg" alt="Worklist" className="sidebar-menu-icon" onClick={() => navigate('/worklist')} style={{cursor:'pointer'}} />
              <img src="/icons/grid-01.svg" alt="Marketplace" className="sidebar-menu-icon" onClick={() => navigate('/marketplace')} style={{cursor:'pointer'}} />
              <img src="/icons/layers-three-02.svg" alt="Projects" className="sidebar-menu-icon" onClick={() => navigate('/projects')} style={{cursor:'pointer'}} />
            </div>
            <div className="sidebar-labels">
              <div className={`sidebar-label ${isActive('/dashboard') ? '' : 'muted'}`} onClick={() => navigate('/dashboard')}>AI Starters</div>
              <div className={`sidebar-label muted`} onClick={() => navigate('/dashboard')}>Dashboard</div>
              <div className={`sidebar-label muted`} onClick={() => navigate('/worklist')}>Worklist</div>
              <div className={`sidebar-label muted`} onClick={() => navigate('/marketplace')}>Marketplace</div>
              <div className={`sidebar-label muted`} onClick={() => navigate('/favorites')}>Favorites</div>
            </div>
          </div>
          <div className="sidebar-divider" style={{marginTop:'180px'}} />
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span className="sidebar-section-title">Projects</span>
              <img src="/icons/chevron-down.svg" alt="expand" className="sidebar-section-chevron" style={{transform:projectsExpanded?'rotate(0deg)':'rotate(-90deg)',transition:'transform 0.2s'}} />
            </div>
            {projectsExpanded && (
              <div>
                <div className="sidebar-item" onClick={() => navigate('/projects')}>
                  <img src="/icons/folder-plus.svg" alt="create" className="sidebar-item-icon" />
                  <span className="sidebar-item-text">Create Project</span>
                </div>
                <div className="sidebar-item">
                  <img src="/icons/folder-check.svg" alt="project" className="sidebar-item-icon" />
                  <span className="sidebar-item-text">Technology Reinvention ...</span>
                </div>
                <div className="sidebar-item">
                  <img src="/icons/folder-check.svg" alt="project" className="sidebar-item-icon" />
                  <span className="sidebar-item-text">Technology Reinvention ...</span>
                </div>
                <div className="sidebar-item">
                  <img src="/icons/folder-check.svg" alt="project" className="sidebar-item-icon" />
                  <span className="sidebar-item-text">Technology Reinvention ...</span>
                </div>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span className="sidebar-section-title">Recent Chats</span>
              <img src="/icons/chevron-down.svg" alt="expand" className="sidebar-section-chevron" style={{transform:chatsExpanded?'rotate(0deg)':'rotate(-90deg)',transition:'transform 0.2s'}} />
            </div>
            {chatsExpanded && (
              <div>
                <div className="sidebar-item">
                  <img src="/icons/message-plus-circle.svg" alt="new chat" className="sidebar-item-icon" />
                  <span className="sidebar-item-text">Start new chat</span>
                </div>
                <div className="sidebar-item">
                  <img src="/icons/message-circle-01.svg" alt="chat" className="sidebar-item-icon" />
                  <span className="sidebar-item-text">Technology Reinvention ...</span>
                </div>
                <div className="sidebar-item">
                  <img src="/icons/message-circle-01.svg" alt="chat" className="sidebar-item-icon" />
                  <span className="sidebar-item-text">Technology Reinvention ...</span>
                </div>
                <div className="sidebar-item">
                  <img src="/icons/message-circle-01.svg" alt="chat" className="sidebar-item-icon" />
                  <span className="sidebar-item-text">Technology Reinvention ...</span>
                </div>
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header">
              <span className="sidebar-section-title">Archives</span>
              <img src="/icons/chevron-down.svg" alt="expand" className="sidebar-section-chevron" style={{transform:'rotate(-90deg)'}} />
            </div>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-avatar">
            <div className="sidebar-avatar-img" />
            <span className="sidebar-avatar-status" />
          </div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">Matthew Hogger</div>
            <div className="sidebar-user-role">Solution Architect</div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="page-container">{children}</div>
        <footer className="footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}