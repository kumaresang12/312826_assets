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
    { path: '/worklist', label: 'New Chat', icon: 'svg-35.svg' },
    { path: '/dashboard', label: 'Dashboard', icon: 'svg-36.svg' },
    { path: '/worklist', label: 'Worklist', icon: 'svg-37.svg' },
    { path: '/marketplace', label: 'Marketplace', icon: 'svg-38.svg' },
    { path: '/projects', label: 'Projects', icon: 'svg-39.svg' },
    { path: '/favorites', label: 'Favorites', icon: 'svg-40.svg' },
  ];

  const projects = [
    { id: '1', name: 'Create Project' },
    { id: '2', name: 'Technology Rein...' },
    { id: '3', name: 'Technology Reinve...' },
    { id: '4', name: 'Technology Reinve...' },
  ];

  const recentChats = [
    { id: '1', name: 'Start new chat' },
    { id: '2', name: 'Technology Reinve...' },
    { id: '3', name: 'Technology Reinve...' },
    { id: '4', name: 'Technology Reinve...' },
  ];

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/vector-14.svg`} alt="Accenture" className="header-logo-icon" />
          <img src={`${BASE}/icons/vector-251.svg`} alt="" className="header-logo-divider" />
          <img src={`${BASE}/icons/group-2061.svg`} alt="" className="header-logo-group" />
          <div className="header-logo-text">
            <img src={`${BASE}/icons/vector-13.svg`} alt="R" className="header-logo-letter" />
            <img src={`${BASE}/icons/vector-12.svg`} alt="E" className="header-logo-letter" />
            <img src={`${BASE}/icons/vector.svg`} alt="I" className="header-logo-letter" />
            <img src={`${BASE}/icons/vector-10.svg`} alt="N" className="header-logo-letter" />
            <img src={`${BASE}/icons/vector-9.svg`} alt="V" className="header-logo-letter" />
            <img src={`${BASE}/icons/vector-8.svg`} alt="E" className="header-logo-letter" />
            <img src={`${BASE}/icons/vector-7.svg`} alt="N" className="header-logo-letter" />
            <img src={`${BASE}/icons/vector-6.svg`} alt="T" className="header-logo-letter" />
            <img src={`${BASE}/icons/vector.svg`} alt="I" className="header-logo-letter" />
            <img src={`${BASE}/icons/vector-4.svg`} alt="O" className="header-logo-letter" />
            <img src={`${BASE}/icons/vector-3.svg`} alt="N" className="header-logo-letter" />
            <img src={`${BASE}/icons/vector-2.svg`} alt="." className="header-logo-letter" />
            <img src={`${BASE}/icons/vector-1.svg`} alt="A" className="header-logo-letter" />
            <img src={`${BASE}/icons/vector.svg`} alt="I" className="header-logo-letter" />
          </div>
        </div>
        <div className="header-actions">
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-31.svg`} alt="Search" className="header-action-icon" />
          </button>
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-32.svg`} alt="Settings" className="header-action-icon" />
          </button>
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-33.svg`} alt="Notifications" className="header-action-icon" />
          </button>
        </div>
      </header>

      <aside className="sidebar">
        <nav className="sidebar-nav">
          {navItems.map((item, idx) => (
            <a
              key={idx}
              className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <img src={`${BASE}/icons/${item.icon}`} alt="" className="nav-item-icon" />
              <span>{item.label}</span>
            </a>
          ))}
        </nav>

        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <span className="sidebar-section-title">Projects</span>
            <img src={`${BASE}/icons/svg-3.svg`} alt="" className="sidebar-section-chevron" />
          </div>
          {projects.map((project) => (
            <div key={project.id} className="sidebar-project-item">
              <img src={`${BASE}/icons/svg-41.svg`} alt="" className="sidebar-project-icon" />
              <span>{project.name}</span>
            </div>
          ))}
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <span className="sidebar-section-title">Recent Chats</span>
            <img src={`${BASE}/icons/svg-3.svg`} alt="" className="sidebar-section-chevron" />
          </div>
          {recentChats.map((chat) => (
            <div key={chat.id} className="sidebar-chat-item">
              <img src={`${BASE}/icons/svg-42.svg`} alt="" className="sidebar-project-icon" />
              <span>{chat.name}</span>
            </div>
          ))}
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <span className="sidebar-section-title">Archives</span>
            <img src={`${BASE}/icons/svg-44.svg`} alt="" className="sidebar-section-chevron" />
          </div>
        </div>

        <div className="sidebar-user">
          <img src={`${BASE}/icons/svg-46.svg`} alt="User" className="sidebar-user-avatar" />
          <div className="sidebar-user-info">
            <span className="sidebar-user-name">Matthew Hogger</span>
            <span className="sidebar-user-role">Solution Architect</span>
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