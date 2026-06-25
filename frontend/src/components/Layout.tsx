import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: 'svg.svg' },
    { path: '/worklist', label: 'Worklist', icon: 'svg-1.svg' },
    { path: '/marketplace', label: 'Marketplace', icon: 'svg-2.svg' },
    { path: '/projects', label: 'Projects', icon: 'svg-3.svg' },
    { path: '/favorites', label: 'Favorites', icon: 'bookmark.svg' },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="home-container">
      <div className="background-effects">
        <div className="bg-ellipse bg-ellipse-1" />
        <div className="bg-ellipse bg-ellipse-2" />
        <div className="bg-ellipse bg-ellipse-3" />
        <div className="bg-ellipse bg-ellipse-4" />
        <div className="bg-ellipse bg-ellipse-5" />
        <div className="bg-ellipse bg-ellipse-6" />
        <div className="bg-vector-1" />
        <div className="bg-vector-2" />
      </div>
      <div className="topbar">
        <div className="logo-container">
          <div className="logo-icon" />
          <span className="logo-text">
            <span>RE</span>
            <span>INVENTION.AI</span>
          </span>
        </div>
        <div className="topbar-actions">
          <button className="topbar-btn" onClick={() => navigate('/search')}>
            <svg className="icon" viewBox="0 0 20 20" fill="none">
              <path d="M17.5 17.5L13.875 13.875M15.8333 9.16667C15.8333 12.8486 12.8486 15.8333 9.16667 15.8333C5.48477 15.8333 2.5 12.8486 2.5 9.16667C2.5 5.48477 5.48477 2.5 9.16667 2.5C12.8486 2.5 15.8333 5.48477 15.8333 9.16667Z" stroke="#808283" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <button className="topbar-btn" onClick={() => {}}>
            <svg className="icon" viewBox="0 0 20 20" fill="none">
              <path d="M17.5 10C17.5 14.1421 14.1421 17.5 10 17.5C5.85786 17.5 2.5 14.1421 2.5 10C2.5 5.85786 5.85786 2.5 10 2.5C14.1421 2.5 17.5 5.85786 17.5 10Z" stroke="#808283" strokeWidth="1.5"/>
              <path d="M10 2.5C10 2.5 12.5 5 12.5 10C12.5 15 10 17.5 10 17.5" stroke="#808283" strokeWidth="1.5"/>
            </svg>
          </button>
          <button className="topbar-btn" onClick={() => navigate('/notifications')}>
            <svg className="icon" viewBox="0 0 20 20" fill="none">
              <path d="M7.79166 17.5C8.35752 18.0187 9.13926 18.3333 10 18.3333C10.8607 18.3333 11.6425 18.0187 12.2083 17.5M15 6.66667C15 5.34058 14.4732 4.06881 13.5355 3.13113C12.5979 2.19345 11.3261 1.66667 10 1.66667C8.67392 1.66667 7.40215 2.19345 6.46447 3.13113C5.52679 4.06881 5 5.34058 5 6.66667C5 9.24182 4.35037 11.005 3.62469 12.1712C3.0126 13.1563 2.70655 13.6489 2.71777 13.784C2.73019 13.9359 2.76238 13.9939 2.88655 14.0847C2.99657 14.1667 3.49361 14.1667 4.48768 14.1667H15.5123C16.5064 14.1667 17.0034 14.1667 17.1135 14.0847C17.2376 13.9939 17.2698 13.9359 17.2822 13.784C17.2935 13.6489 16.9874 13.1563 16.3753 12.1712C15.6496 11.005 15 9.24182 15 6.66667Z" stroke="#808283" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span className="notification-dot" />
          </button>
        </div>
      </div>
      <aside className="sidebar">
        <div className="sidebar-top">
          <button className="new-chat-btn" onClick={() => navigate('/')}>
            <div className="new-chat-icon">
              <div className="ai-icon" />
            </div>
            <span className="new-chat-text">New Chat</span>
          </button>
        </div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <button
              key={item.path}
              className={`nav-item ${isActive(item.path) ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <div className="nav-icon-container">
                <img
                  src={`${BASE}/icons/${item.icon}`}
                  alt={item.label}
                  className="nav-icon"
                />
              </div>
              <span className="nav-text">{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-middle">
          <div className="sidebar-scroll">
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="section-header">
                <span className="section-title">Projects</span>
                <img src={`${BASE}/icons/svg-4.svg`} alt="expand" className="section-chevron" />
              </button>
              <div className="section-list">
                <button className="section-item" onClick={() => navigate('/projects/new')}>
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
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="section-header">
                <span className="section-title">Recent Chats</span>
                <img src={`${BASE}/icons/svg-4.svg`} alt="expand" className="section-chevron" />
              </button>
              <div className="section-list">
                <button className="section-item" onClick={() => navigate('/chats/new')}>
                  <svg className="section-item-icon" viewBox="0 0 18 18" fill="none">
                    <path d="M2 16V3.8C2 3.51997 2 3.37996 2.0545 3.273C2.10243 3.17892 2.17892 3.10243 2.273 3.0545C2.37996 3 2.51997 3 2.8 3H15.2C15.48 3 15.62 3 15.727 3.0545C15.8211 3.10243 15.8976 3.17892 15.9455 3.273C16 3.37996 16 3.51997 16 3.8V12.2C16 12.48 16 12.62 15.9455 12.727C15.8976 12.8211 15.8211 12.8976 15.727 12.9455C15.62 13 15.48 13 15.2 13H5L2 16Z" stroke="#75787A" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M9 6V10" stroke="#75787A" strokeLinecap="round"/>
                    <path d="M7 8H11" stroke="#75787A" strokeLinecap="round"/>
                  </svg>
                  <span className="section-item-text">Start new chat</span>
                </button>
                <button className="section-item" onClick={() => navigate('/chats/1')}>
                  <svg className="section-item-icon" viewBox="0 0 18 18" fill="none">
                    <path d="M2 16V3.8C2 3.51997 2 3.37996 2.0545 3.273C2.10243 3.17892 2.17892 3.10243 2.273 3.0545C2.37996 3 2.51997 3 2.8 3H15.2C15.48 3 15.62 3 15.727 3.0545C15.8211 3.10243 15.8976 3.17892 15.9455 3.273C16 3.37996 16 3.51997 16 3.8V12.2C16 12.48 16 12.62 15.9455 12.727C15.8976 12.8211 15.8211 12.8976 15.727 12.9455C15.62 13 15.48 13 15.2 13H5L2 16Z" stroke="#75787A" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <span className="section-item-text">Technology Reinventi…</span>
                </button>
                <button className="section-item" onClick={() => navigate('/chats/2')}>
                  <svg className="section-item-icon" viewBox="0 0 18 18" fill="none">
                    <path d="M2 16V3.8C2 3.51997 2 3.37996 2.0545 3.273C2.10243 3.17892 2.17892 3.10243 2.273 3.0545C2.37996 3 2.51997 3 2.8 3H15.2C15.48 3 15.62 3 15.727 3.0545C15.8211 3.10243 15.8976 3.17892 15.9455 3.273C16 3.37996 16 3.51997 16 3.8V12.2C16 12.48 16 12.62 15.9455 12.727C15.8976 12.8211 15.8211 12.8976 15.727 12.9455C15.62 13 15.48 13 15.2 13H5L2 16Z" stroke="#75787A" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <span className="section-item-text">Technology Reinventi…</span>
                </button>
                <button className="section-item" onClick={() => navigate('/chats/3')}>
                  <svg className="section-item-icon" viewBox="0 0 18 18" fill="none">
                    <path d="M2 16V3.8C2 3.51997 2 3.37996 2.0545 3.273C2.10243 3.17892 2.17892 3.10243 2.273 3.0545C2.37996 3 2.51997 3 2.8 3H15.2C15.48 3 15.62 3 15.727 3.0545C15.8211 3.10243 15.8976 3.17892 15.9455 3.273C16 3.37996 16 3.51997 16 3.8V12.2C16 12.48 16 12.62 15.9455 12.727C15.8976 12.8211 15.8211 12.8976 15.727 12.9455C15.62 13 15.48 13 15.2 13H5L2 16Z" stroke="#75787A" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <span className="section-item-text">Technology Reinventi…</span>
                </button>
              </div>
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="section-header">
                <span className="section-title">Archives</span>
                <svg className="section-chevron collapsed" viewBox="0 0 14 14" fill="none">
                  <path d="M4 5L7 8L10 5" stroke="#1B203C" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="avatar-container">
              <div className="avatar">
                <div style={{ width: '100%', height: '100%', background: 'var(--color-light)' }} />
              </div>
              <div className="status-indicator" />
            </div>
            <div className="user-info">
              <span className="user-name">Matthew Hogger</span>
              <span className="user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
};

export default Layout;