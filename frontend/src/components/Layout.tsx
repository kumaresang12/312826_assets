import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE, get_chats, get_projects, create_chat } from '../api-client';
import type { Chat, Project } from '../types';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(false);
  const [recentProjects, setRecentProjects] = useState<Project[]>([]);
  const [recentChats, setRecentChats] = useState<Chat[]>([]);
  useEffect(() => {
    const loadData = async () => {
      try {
        const [projRes, chatRes] = await Promise.all([
          get_projects({ page_size: 3 }),
          get_chats({ page_size: 3, is_archived: false })
        ]);
        setRecentProjects(projRes.items);
        setRecentChats(chatRes.items);
      } catch (e) { console.error(e); }
    };
    loadData();
  }, []);
  const handleNewChat = async () => {
    try {
      const chat = await create_chat({ title: 'New Chat' });
      console.log('Created chat:', chat.id);
    } catch (e) { console.error(e); }
  };
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  const isDashboard = isActive('/dashboard');
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/group-2061-3.svg`} alt="logo" className="header-logo-icon" />
          <span className="header-logo-text"><span>RE</span><span>INVENTION.AI</span></span>
        </div>
        <div className="header-actions">
          <button className="header-action-btn" onClick={() => console.log('Search clicked')}>
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" />
          </button>
          <button className="header-action-btn" onClick={() => console.log('Theme toggle')}>
            <img src={`${BASE}/icons/moon-01.svg`} alt="theme" />
          </button>
          <button className="header-action-btn" onClick={() => console.log('Notifications')}>
            <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" />
            <div className="header-notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <nav className="sidebar-nav">
              <div className="sidebar-nav-item" onClick={() => navigate('/dashboard')}>
                <div className={`sidebar-nav-icon ${isDashboard ? 'active' : ''}`}>
                  <img src={`${BASE}/icons/stars-01.svg`} alt="AI Starters" style={{ width: 22, height: 22, filter: isDashboard ? 'brightness(0) invert(1)' : 'none' }} />
                </div>
                <span className={`sidebar-nav-text ${isDashboard ? 'active' : ''}`}>AI Starters</span>
              </div>
              <div className="sidebar-nav-item" onClick={() => navigate('/dashboard')}>
                <div className="sidebar-nav-icon">
                  <img src={`${BASE}/icons/home-05.svg`} alt="Dashboard" style={{ width: 22, height: 22 }} />
                </div>
                <span className="sidebar-nav-text">Dashboard</span>
              </div>
              <div className="sidebar-nav-item" onClick={() => navigate('/worklist')}>
                <div className={`sidebar-nav-icon ${isActive('/worklist') ? 'active' : ''}`}>
                  <img src={`${BASE}/icons/clipboard-check.svg`} alt="Worklist" style={{ width: 22, height: 22, filter: isActive('/worklist') ? 'brightness(0) invert(1)' : 'none' }} />
                </div>
                <span className={`sidebar-nav-text ${isActive('/worklist') ? 'active' : ''}`}>Worklist</span>
              </div>
              <div className="sidebar-nav-item" onClick={() => navigate('/marketplace')}>
                <div className={`sidebar-nav-icon ${isActive('/marketplace') ? 'active' : ''}`}>
                  <img src={`${BASE}/icons/grid-01.svg`} alt="Marketplace" style={{ width: 22, height: 22, filter: isActive('/marketplace') ? 'brightness(0) invert(1)' : 'none' }} />
                </div>
                <span className={`sidebar-nav-text ${isActive('/marketplace') ? 'active' : ''}`}>Marketplace</span>
              </div>
              <div className="sidebar-nav-item" onClick={() => navigate('/favorites')}>
                <div className={`sidebar-nav-icon ${isActive('/favorites') ? 'active' : ''}`}>
                  <img src={`${BASE}/icons/layers-three-02.svg`} alt="Favorites" style={{ width: 22, height: 22, filter: isActive('/favorites') ? 'brightness(0) invert(1)' : 'none' }} />
                </div>
                <span className={`sidebar-nav-text ${isActive('/favorites') ? 'active' : ''}`}>Favorites</span>
              </div>
            </nav>
          </div>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span className="sidebar-section-title">Projects</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" className="sidebar-section-icon" style={{ transform: projectsExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }} />
            </div>
            {projectsExpanded && (
              <div>
                <div className="sidebar-project-item" onClick={() => console.log('Create project')}>
                  <img src={`${BASE}/icons/folder-plus.svg`} alt="create" />
                  <span className="sidebar-project-name">Create Project</span>
                </div>
                {recentProjects.length > 0 ? recentProjects.map(p => (
                  <div key={p.id} className="sidebar-project-item" onClick={() => navigate(`/projects/${p.id}`)}>
                    <img src={`${BASE}/icons/folder-check.svg`} alt="project" />
                    <span className="sidebar-project-name">{p.name.length > 22 ? p.name.slice(0, 22) + '...' : p.name}</span>
                  </div>
                )) : (
                  <>
                    <div className="sidebar-project-item">
                      <img src={`${BASE}/icons/folder-check.svg`} alt="project" />
                      <span className="sidebar-project-name">Technology Reinvention ...</span>
                    </div>
                    <div className="sidebar-project-item">
                      <img src={`${BASE}/icons/folder-check.svg`} alt="project" />
                      <span className="sidebar-project-name">Technology Reinvention ...</span>
                    </div>
                    <div className="sidebar-project-item">
                      <img src={`${BASE}/icons/folder-check.svg`} alt="project" />
                      <span className="sidebar-project-name">Technology Reinvention ...</span>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span className="sidebar-section-title">Recent Chats</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" className="sidebar-section-icon" style={{ transform: chatsExpanded ? 'rotate(0deg)' : 'rotate(180deg)' }} />
            </div>
            {chatsExpanded && (
              <div>
                <div className="sidebar-project-item" onClick={handleNewChat}>
                  <img src={`${BASE}/icons/message-plus-circle.svg`} alt="new chat" />
                  <span className="sidebar-project-name">Start new chat</span>
                </div>
                {recentChats.length > 0 ? recentChats.map(c => (
                  <div key={c.id} className="sidebar-project-item" onClick={() => console.log('Open chat', c.id)}>
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" />
                    <span className="sidebar-project-name">{c.title.length > 22 ? c.title.slice(0, 22) + '...' : c.title}</span>
                  </div>
                )) : (
                  <>
                    <div className="sidebar-project-item">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" />
                      <span className="sidebar-project-name">Technology Reinvention ...</span>
                    </div>
                    <div className="sidebar-project-item">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" />
                      <span className="sidebar-project-name">Technology Reinvention ...</span>
                    </div>
                    <div className="sidebar-project-item">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" />
                      <span className="sidebar-project-name">Technology Reinvention ...</span>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-section-header" onClick={() => setArchivesExpanded(!archivesExpanded)}>
              <span className="sidebar-section-title">Archives</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" className="sidebar-section-icon" style={{ transform: archivesExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </div>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-avatar" style={{ position: 'relative' }}>
            <div style={{ width: 34, height: 34, background: 'linear-gradient(180deg, #B7A8F9 0%, #FFD2D4 100%)', borderRadius: '50%' }} />
            <div className="sidebar-user-status" />
          </div>
          <div className="sidebar-user-info">
            <span className="sidebar-user-name">Matthew Hogger</span>
            <span className="sidebar-user-role">Solution Architect</span>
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