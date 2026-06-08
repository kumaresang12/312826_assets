import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
interface LayoutProps { children: React.ReactNode; }
const Layout: React.FC<LayoutProps> = ({ children }) => {
  const location = useLocation();
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <div className="header-logo-icon-wrapper">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="11" stroke="url(#logoGrad1)" strokeWidth="3"/>
              <circle cx="12" cy="12" r="5" stroke="url(#logoGrad2)" strokeWidth="4"/>
              <defs>
                <linearGradient id="logoGrad1" x1="0" y1="0" x2="24" y2="24"><stop stopColor="#46AFB8"/><stop offset="1" stopColor="#D9A439"/></linearGradient>
                <linearGradient id="logoGrad2" x1="7" y1="7" x2="17" y2="17"><stop stopColor="#46AFB8"/><stop offset="1" stopColor="#D9A439"/></linearGradient>
              </defs>
            </svg>
          </div>
          <span className="header-brand-text"><strong>RE</strong>INVENTION.AI</span>
        </div>
        <div className="header-actions">
          <button className="header-action-btn header-action-circle" aria-label="Search">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <circle cx="9" cy="9" r="6" stroke="#808283" strokeWidth="1.5"/>
              <path d="M14 14L18 18" stroke="#808283" strokeWidth="1.5"/>
            </svg>
          </button>
          <button className="header-action-btn header-action-circle" aria-label="Theme">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M17 10C17 13.866 13.866 17 10 17C6.13401 17 3 13.866 3 10C3 6.13401 6.13401 3 10 3C10.2761 3 10.5 2.77614 10.5 2.5C10.5 2.22386 10.2761 2 10 2C5.58172 2 2 5.58172 2 10C2 14.4183 5.58172 18 10 18C14.4183 18 18 14.4183 18 10C18 9.72386 17.7761 9.5 17.5 9.5C17.2239 9.5 17 9.72386 17 10Z" stroke="#808283" strokeWidth="1.5"/>
            </svg>
          </button>
          <button className="header-action-btn header-action-circle" aria-label="Notifications">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M5 8C5 5.23858 7.23858 3 10 3C12.7614 3 15 5.23858 15 8V13H5V8Z" stroke="#808283" strokeWidth="1.5"/>
              <path d="M8 16H12" stroke="#808283" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <NavLink to="/ai-starters" className={`nav-item ${isActive('/ai-starters') ? 'active' : ''}`}>
              <div className="nav-icon">
                <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                  <path d="M11 2L13.5 8.5L20 11L13.5 13.5L11 20L8.5 13.5L2 11L8.5 8.5L11 2Z" stroke={isActive('/ai-starters') ? '#FCFDFD' : '#74777A'} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M17 3L18 5.5L20.5 6.5L18 7.5L17 10L16 7.5L13.5 6.5L16 5.5L17 3Z" stroke={isActive('/ai-starters') ? '#FCFDFD' : '#74777A'} strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <span>AI Starters</span>
            </NavLink>
          </div>
          <nav className="sidebar-nav">
            <NavLink to="/dashboard" className={`nav-item ${isActive('/dashboard') ? 'active' : ''}`}>
              <div className="nav-icon">
                <svg width="22" height="22" viewBox="0 0 22 22" fill="none" strokeWidth="1.5">
                  <path d="M3 11L11 3L19 11V19H3V11Z" stroke="currentColor"/>
                  <path d="M9 19V13H13V19" stroke="currentColor"/>
                </svg>
              </div>
              <span>Dashboard</span>
            </NavLink>
            <NavLink to="/worklist" className={`nav-item ${isActive('/worklist') ? 'active' : ''}`}>
              <div className="nav-icon">
                <svg width="22" height="22" viewBox="0 0 22 22" fill="none" strokeWidth="1.5">
                  <rect x="3" y="3" width="16" height="16" rx="2" stroke="currentColor"/>
                  <path d="M7 8L9 10L13 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M7 14H15" stroke="currentColor" strokeLinecap="round"/>
                </svg>
              </div>
              <span>Worklist</span>
            </NavLink>
            <NavLink to="/marketplace" className={`nav-item ${isActive('/marketplace') ? 'active' : ''}`}>
              <div className="nav-icon">
                <svg width="22" height="22" viewBox="0 0 22 22" fill="none" strokeWidth="1.5">
                  <rect x="3" y="3" width="6" height="6" rx="1" stroke="currentColor"/>
                  <rect x="13" y="3" width="6" height="6" rx="1" stroke="currentColor"/>
                  <rect x="3" y="13" width="6" height="6" rx="1" stroke="currentColor"/>
                  <rect x="13" y="13" width="6" height="6" rx="1" stroke="currentColor"/>
                </svg>
              </div>
              <span>Marketplace</span>
            </NavLink>
            <NavLink to="/favorites" className={`nav-item ${isActive('/favorites') ? 'active' : ''}`}>
              <div className="nav-icon">
                <svg width="22" height="22" viewBox="0 0 22 22" fill="none" strokeWidth="1.5">
                  <path d="M4 8C4 5 6 3 9 3C11 3 12.5 4 13.5 5.5L11 8L13.5 5.5C14.5 4 16 3 18 3C21 3 23 5 18 11L11 19L4 11C-1 5 1 3 4 3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <span>Favorites</span>
            </NavLink>
          </nav>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header">
              <span>Projects</span>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M5 6L8 10L11 6" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round"/></svg>
            </div>
            <NavLink to="/projects" className="sidebar-project-item" style={{ textDecoration: 'none' }}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" strokeWidth="1">
                <rect x="2" y="3" width="10" height="8" rx="1" stroke="#74777A"/>
                <path d="M5 7H9M7 5V9" stroke="#74777A"/>
              </svg>
              <span>Create Project</span>
            </NavLink>
            <div className="sidebar-project-item">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" strokeWidth="1">
                <rect x="2" y="3" width="10" height="8" rx="1" stroke="#74777A"/>
                <path d="M5 7H9" stroke="#74777A"/>
              </svg>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Technology Reinvention ...</span>
            </div>
            <div className="sidebar-project-item">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" strokeWidth="1">
                <rect x="2" y="3" width="10" height="8" rx="1" stroke="#74777A"/>
                <path d="M5 7H9" stroke="#74777A"/>
              </svg>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Technology Reinvention ...</span>
            </div>
            <div className="sidebar-project-item">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" strokeWidth="1">
                <rect x="2" y="3" width="10" height="8" rx="1" stroke="#74777A"/>
                <path d="M5 7H9" stroke="#74777A"/>
              </svg>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Technology Reinvention ...</span>
            </div>
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header">
              <span>Recent Chats</span>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M5 6L8 10L11 6" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round"/></svg>
            </div>
            <div className="sidebar-project-item">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" strokeWidth="1">
                <circle cx="7" cy="7" r="5" stroke="#74777A"/>
                <path d="M7 5V7L8.5 8.5" stroke="#74777A" strokeLinecap="round"/>
              </svg>
              <span>Start new chat</span>
            </div>
            <div className="sidebar-project-item">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" strokeWidth="1">
                <path d="M2 4C2 2.89543 2.89543 2 4 2H10C11.1046 2 12 2.89543 12 4V8C12 9.10457 11.1046 10 10 10H5L2 12V4Z" stroke="#74777A"/>
              </svg>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Technology Reinvention ...</span>
            </div>
            <div className="sidebar-project-item">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" strokeWidth="1">
                <path d="M2 4C2 2.89543 2.89543 2 4 2H10C11.1046 2 12 2.89543 12 4V8C12 9.10457 11.1046 10 10 10H5L2 12V4Z" stroke="#74777A"/>
              </svg>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Technology Reinvention ...</span>
            </div>
            <div className="sidebar-project-item">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" strokeWidth="1">
                <path d="M2 4C2 2.89543 2.89543 2 4 2H10C11.1046 2 12 2.89543 12 4V8C12 9.10457 11.1046 10 10 10H5L2 12V4Z" stroke="#74777A"/>
              </svg>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Technology Reinvention ...</span>
            </div>
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <NavLink to="/archives" className="sidebar-section-header" style={{ textDecoration: 'none' }}>
              <span>Archives</span>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M6 5L10 8L6 11" stroke="#74777A" strokeWidth="1.5" strokeLinecap="round"/></svg>
            </NavLink>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-avatar">
            <div className="sidebar-avatar-img" />
            <div className="sidebar-avatar-status" />
          </div>
          <div className="sidebar-user-info">
            <span className="sidebar-user-name">Matthew Hogger</span>
            <span className="sidebar-user-role">Solution Architect</span>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="main-container">{children}</div>
        <footer className="footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
};
export default Layout;