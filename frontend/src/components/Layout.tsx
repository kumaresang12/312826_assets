import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/group-2061-3.svg`} alt="Logo" className="header-logo-icon" />
          <span className="header-logo-text">
            <span className="re">RE</span>
            <span className="invention">INVENTION.AI</span>
          </span>
        </div>
        <div className="header-actions">
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" />
          </button>
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" />
          </button>
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 0 }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
              <NavLink to="/ai-starters" style={{ textDecoration: 'none' }}>
                <div className={`nav-icon-btn ${isActive('/ai-starters') ? 'active' : ''}`}>
                  <img src={`${BASE}/icons/stars-01.svg`} alt="AI Starters" style={{ width: 22, height: 22 }} />
                </div>
              </NavLink>
              <div className="menus-wrapper">
                <NavLink to="/dashboard" className={`nav-row ${isActive('/dashboard') ? 'active' : ''}`} style={{ textDecoration: 'none' }}>
                  <img src={`${BASE}/icons/home-05.svg`} alt="Dashboard" className="nav-row-icon" />
                </NavLink>
                <NavLink to="/worklist" className={`nav-row ${isActive('/worklist') ? 'active' : ''}`} style={{ textDecoration: 'none' }}>
                  <img src={`${BASE}/icons/clipboard-check.svg`} alt="Worklist" className="nav-row-icon" />
                </NavLink>
                <NavLink to="/marketplace" className={`nav-row ${isActive('/marketplace') ? 'active' : ''}`} style={{ textDecoration: 'none' }}>
                  <img src={`${BASE}/icons/grid-01.svg`} alt="Marketplace" className="nav-row-icon" />
                </NavLink>
                <NavLink to="/favorites" className={`nav-row ${isActive('/favorites') ? 'active' : ''}`} style={{ textDecoration: 'none' }}>
                  <img src={`${BASE}/icons/layers-three-02.svg`} alt="Favorites" className="nav-row-icon" />
                </NavLink>
              </div>
            </div>
            <div style={{ marginLeft: 11, display: 'flex', flexDirection: 'column', gap: 0 }}>
              <NavLink to="/ai-starters" style={{ textDecoration: 'none', height: 35, display: 'flex', alignItems: 'center' }}>
                <span style={{ fontFamily: 'Graphik, Inter, sans-serif', fontSize: 14, fontWeight: isActive('/ai-starters') ? 500 : 400, color: isActive('/ai-starters') ? '#1D163D' : '#74777A', letterSpacing: -0.42 }}>AI Starters</span>
              </NavLink>
              <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 23 }}>
                <NavLink to="/dashboard" style={{ textDecoration: 'none', height: 22, display: 'flex', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'Graphik, Inter, sans-serif', fontSize: 14, fontWeight: isActive('/dashboard') ? 500 : 400, color: isActive('/dashboard') ? '#1D163D' : '#74777A', letterSpacing: -0.42 }}>Dashboard</span>
                </NavLink>
                <NavLink to="/worklist" style={{ textDecoration: 'none', height: 22, display: 'flex', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'Graphik, Inter, sans-serif', fontSize: 14, fontWeight: isActive('/worklist') ? 500 : 400, color: isActive('/worklist') ? '#1D163D' : '#74777A', letterSpacing: -0.42 }}>Worklist</span>
                </NavLink>
                <NavLink to="/marketplace" style={{ textDecoration: 'none', height: 22, display: 'flex', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'Graphik, Inter, sans-serif', fontSize: 14, fontWeight: isActive('/marketplace') ? 500 : 400, color: isActive('/marketplace') ? '#1D163D' : '#74777A', letterSpacing: -0.42 }}>Marketplace</span>
                </NavLink>
                <NavLink to="/favorites" style={{ textDecoration: 'none', height: 22, display: 'flex', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'Graphik, Inter, sans-serif', fontSize: 14, fontWeight: isActive('/favorites') ? 500 : 400, color: isActive('/favorites') ? '#1D163D' : '#74777A', letterSpacing: -0.42 }}>Favorites</span>
                </NavLink>
              </div>
            </div>
          </div>
        </div>
        <div className="sidebar-content">
          <div className="sidebar-content-inner">
            <div className="sidebar-divider" style={{ margin: '12px 1px' }} />
            <div className="sidebar-section">
              <button className="sidebar-section-header">
                <span className="sidebar-section-title">Projects</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="Toggle" className="sidebar-section-icon rotated" style={{ width: 16, height: 16 }} />
              </button>
              <div className="sidebar-list">
                <button className="sidebar-list-item" onClick={() => navigate('/projects')}>
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/folder-plus.svg`} alt="Create" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Create Project</span>
                  </div>
                </button>
                <button className="sidebar-list-item">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/folder-check.svg`} alt="Project" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                  </div>
                </button>
                <button className="sidebar-list-item">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/folder-check.svg`} alt="Project" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                  </div>
                </button>
                <button className="sidebar-list-item">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/folder-check.svg`} alt="Project" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                  </div>
                </button>
              </div>
            </div>
            <div className="sidebar-divider" style={{ margin: '12px 1px' }} />
            <div className="sidebar-section">
              <button className="sidebar-section-header">
                <span className="sidebar-section-title">Recent Chats</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="Toggle" className="sidebar-section-icon" style={{ width: 16, height: 16, transform: 'rotate(180deg)' }} />
              </button>
              <div className="sidebar-list">
                <button className="sidebar-list-item" onClick={() => {}}>
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/message-plus-circle.svg`} alt="New chat" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Start new chat</span>
                  </div>
                </button>
                <button className="sidebar-list-item">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                  </div>
                </button>
                <button className="sidebar-list-item">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                  </div>
                </button>
                <button className="sidebar-list-item">
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Technology Reinvention ...</span>
                  </div>
                </button>
              </div>
            </div>
            <div className="sidebar-divider" style={{ margin: '0 1px' }} />
            <div className="sidebar-section" style={{ paddingTop: 12 }}>
              <button className="sidebar-section-header" style={{ marginBottom: 0 }}>
                <span className="sidebar-section-title">Archives</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="Toggle" className="sidebar-section-icon" style={{ width: 16, height: 16, transform: 'rotate(-90deg)' }} />
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-content">
            <div className="sidebar-user-avatar">
              <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'linear-gradient(180deg, #B7A8F9 0%, #FFD2D4 100%)' }} />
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