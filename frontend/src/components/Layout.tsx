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
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  useEffect(() => {
    const loadSidebarData = async () => {
      try {
        const [projectsRes, chatsRes] = await Promise.all([
          get_projects({ page_size: 3, sort_by: 'updated_at', order: 'desc' }),
          get_chats({ limit: 3, is_archived: false })
        ]);
        setRecentProjects(projectsRes.items);
        setRecentChats(chatsRes.items);
      } catch (e) {
        console.error('Failed to load sidebar data:', e);
      }
    };
    loadSidebarData();
  }, []);

  useEffect(() => {
    document.body.classList.toggle('dark-mode', darkMode);
    localStorage.setItem('theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const handleStartNewChat = async () => {
    try {
      const chat = await create_chat({ title: 'New Chat' });
      navigate(`/chat/${chat.id}`);
    } catch (e) {
      console.error('Failed to create chat:', e);
    }
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-content">
          <div className="sidebar-nav-icons">
            <button className="ai-starter-btn" onClick={handleStartNewChat} title="AI Starters">
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" style={{ width: 22, height: 22 }} />
            </button>
            <nav className="nav-menu">
              <img src={`${BASE}/icons/home-05.svg`} alt="Dashboard" className="nav-icon" onClick={() => navigate('/')} style={{ opacity: isActive('/') ? 1 : 0.6 }} />
              <img src={`${BASE}/icons/clipboard-check.svg`} alt="Worklist" className="nav-icon" onClick={() => navigate('/worklist')} style={{ opacity: isActive('/worklist') ? 1 : 0.6 }} />
              <img src={`${BASE}/icons/grid-01.svg`} alt="Marketplace" className="nav-icon" onClick={() => navigate('/marketplace')} style={{ opacity: isActive('/marketplace') ? 1 : 0.6 }} />
              <img src={`${BASE}/icons/layers-three-02.svg`} alt="Favorites" className="nav-icon" onClick={() => navigate('/favorites')} style={{ opacity: isActive('/favorites') ? 1 : 0.6 }} />
            </nav>
          </div>
          <div className="sidebar-labels">
            <span className={`nav-label ${isActive('/') ? '' : 'inactive'}`} onClick={() => navigate('/')}>AI Starters</span>
            <span className={`nav-label ${isActive('/') ? '' : 'inactive'}`} onClick={() => navigate('/')}>Dashboard</span>
            <span className={`nav-label ${isActive('/worklist') ? '' : 'inactive'}`} onClick={() => navigate('/worklist')}>Worklist</span>
            <span className={`nav-label ${isActive('/marketplace') ? '' : 'inactive'}`} onClick={() => navigate('/marketplace')}>Marketplace</span>
            <span className={`nav-label ${isActive('/favorites') ? '' : 'inactive'}`} onClick={() => navigate('/favorites')}>Favorites</span>
          </div>
          <div className="sidebar-section" style={{ marginTop: 167 }}>
            <div className="section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span>Projects</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" style={{ transform: projectsExpanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }} />
            </div>
            {projectsExpanded && (
              <div className="section-items">
                <div className="section-item" onClick={() => navigate('/projects')}>
                  <img src={`${BASE}/icons/folder-plus.svg`} alt="folder" />
                  <span>Create Project</span>
                </div>
                {recentProjects.map(p => (
                  <div key={p.id} className="section-item" onClick={() => navigate(`/projects/${p.id}`)}>
                    <img src={`${BASE}/icons/folder-check.svg`} alt="folder" />
                    <span>{p.name.length > 22 ? p.name.slice(0, 22) + '...' : p.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-section">
            <div className="section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span>Recent Chats</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" style={{ transform: chatsExpanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }} />
            </div>
            {chatsExpanded && (
              <div className="section-items">
                <div className="section-item" onClick={handleStartNewChat}>
                  <img src={`${BASE}/icons/message-plus-circle.svg`} alt="message" />
                  <span>Start new chat</span>
                </div>
                {recentChats.map(c => (
                  <div key={c.id} className="section-item" onClick={() => navigate(`/chat/${c.id}`)}>
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="message" />
                    <span>{c.title.length > 22 ? c.title.slice(0, 22) + '...' : c.title}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-section" style={{ borderTop: '1px solid var(--color-border-light)', paddingTop: 12 }}>
            <div className="section-header" onClick={() => setArchivesExpanded(!archivesExpanded)} style={{ paddingLeft: 24 }}>
              <span>Archives</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" style={{ transform: archivesExpanded ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.2s' }} />
            </div>
          </div>
        </div>
        <div className="sidebar-user" onClick={() => navigate('/profile')}>
          <div className="user-avatar">
            <div className="user-avatar-img" />
            <div className="user-status" />
          </div>
          <div className="user-info">
            <span className="user-name">Matthew Hogger</span>
            <span className="user-title">Solution Architect</span>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <header className="header">
          <div className="logo">
            <img src={`${BASE}/icons/desktop-95-9.svg`} alt="logo" className="logo-icon" />
            <span className="logo-text"><span>RE</span><span>INVENTION.AI</span></span>
          </div>
          <div className="header-actions">
            <button className="header-btn" onClick={() => navigate('/search')} title="Search">
              <img src={`${BASE}/icons/search-lg.svg`} alt="search" />
            </button>
            <button className="header-btn" onClick={() => setDarkMode(!darkMode)} title="Toggle theme">
              <img src={`${BASE}/icons/moon-01.svg`} alt="theme" />
            </button>
            <button className="header-btn" onClick={() => setNotificationsOpen(!notificationsOpen)} title="Notifications">
              <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" />
              <span className="notification-dot" />
            </button>
          </div>
        </header>
        {children}
        <span className="copyright">© 2026 Accenture. All rights reserved.</span>
      </main>
    </div>
  );
}