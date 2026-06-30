import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: 'svg.svg' },
    { path: '/worklist', label: 'Worklist', icon: 'svg-1.svg' },
    { path: '/marketplace', label: 'Marketplace', icon: 'svg-2.svg' },
    { path: '/projects', label: 'Projects', icon: 'svg-3.svg' },
    { path: '/favorites', label: 'Favorites', icon: 'svg-3.svg' },
  ];

  return (
    <div className="home-page">
      <div className="home-bg-effects">
        <div className="bg-ellipse bg-ellipse-1" />
        <div className="bg-ellipse bg-ellipse-2" />
        <div className="bg-ellipse bg-ellipse-3" />
        <div className="bg-ellipse bg-ellipse-4" />
        <div className="bg-ellipse bg-ellipse-5" />
      </div>
      <header className="home-header">
        <div className="header-logo">
          <img src={`${BASE}/icons/group-2061.svg`} alt="Logo" className="logo-icon" />
          <span className="logo-text"><span>RE</span><span>INVENTION.AI</span></span>
        </div>
        <div className="header-actions">
          <button className="header-icon-btn" onClick={() => navigate('/')}>
            <img src={`${BASE}/icons/svg.svg`} alt="Search" />
          </button>
          <button className="header-icon-btn">
            <img src={`${BASE}/icons/svg.svg`} alt="Theme" />
          </button>
          <button className="header-icon-btn">
            <img src={`${BASE}/icons/svg.svg`} alt="Notifications" />
            <span className="notification-dot" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <button className="new-chat-btn" onClick={() => navigate('/')}>
            <div className="new-chat-icon">
              <img src={`${BASE}/icons/svg.svg`} alt="New Chat" style={{ width: 20, height: 20 }} />
            </div>
            <span className="new-chat-text">New Chat</span>
          </button>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <button
              key={item.path}
              className={`nav-btn ${location.pathname === item.path ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <div className="nav-icon-wrapper">
                <img src={`${BASE}/icons/${item.icon}`} alt={item.label} />
              </div>
              <span className="nav-text">{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-middle" />
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar-wrapper">
              <div className="user-avatar" />
              <div className="user-status" />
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