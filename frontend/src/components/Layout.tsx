import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { get_projects, get_chats, create_chat } from '../api-client';
import type { ProjectResponse, ChatResponse } from '../types';
interface LayoutProps { children: React.ReactNode; }
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [chats, setChats] = useState<ChatResponse[]>([]);
  const [sections, setSections] = useState({ projects: true, recentChats: true, archives: false });
  const [creatingChat, setCreatingChat] = useState(false);
  useEffect(() => {
    const loadSidebarData = async () => {
      try {
        const [projRes, chatRes] = await Promise.all([
          get_projects({ page_size: 3 }),
          get_chats({ is_archived: false, page_size: 3 })
        ]);
        setProjects(projRes.items);
        setChats(chatRes.items);
      } catch (e) { console.error('Failed to load sidebar data', e); }
    };
    loadSidebarData();
  }, []);
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  const handleNewChat = async () => {
    if (creatingChat) return;
    setCreatingChat(true);
    try {
      const chat = await create_chat({ title: 'New Chat' });
      navigate(`/chats/${chat.id}`);
    } catch (e) { console.error('Failed to create chat', e); }
    finally { setCreatingChat(false); }
  };
  const toggleSection = (section: keyof typeof sections) => {
    setSections(prev => ({ ...prev, [section]: !prev[section] }));
  };
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src="/icons/group-2061-3.svg" alt="logo" className="header-logo-icon" />
          <span className="header-logo-text"><span className="bold">RE</span><span className="light">INVENTION.AI</span></span>
        </div>
        <div className="header-actions">
          <button className="header-action-btn"><img src="/icons/search-lg.svg" alt="search" /></button>
          <button className="header-action-btn"><img src="/icons/moon-01.svg" alt="theme" /></button>
          <button className="header-action-btn">
            <img src="/icons/bell-01.svg" alt="notifications" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <nav className="sidebar-nav">
              <button className={`nav-item${isActive('/dashboard') ? ' active' : ''}`} onClick={() => navigate('/dashboard')}>
                <div className={`nav-icon-wrapper${isActive('/dashboard') ? ' active' : ''}`}>
                  <img src="/icons/stars-01.svg" alt="ai starters" style={{ filter: isActive('/dashboard') ? 'brightness(0) invert(1)' : 'none' }} />
                </div>
                <span className="nav-text">AI Starters</span>
              </button>
              <button className={`nav-item${location.pathname === '/home' ? ' active' : ''}`} onClick={() => navigate('/dashboard')}>
                <div className="nav-icon-wrapper">
                  <img src="/icons/home-05.svg" alt="dashboard" />
                </div>
                <span className="nav-text">Dashboard</span>
              </button>
              <button className={`nav-item${isActive('/worklist') ? ' active' : ''}`} onClick={() => navigate('/worklist')}>
                <div className={`nav-icon-wrapper${isActive('/worklist') ? ' active' : ''}`}>
                  <img src="/icons/clipboard-check.svg" alt="worklist" />
                </div>
                <span className="nav-text">Worklist</span>
              </button>
              <button className={`nav-item${isActive('/marketplace') ? ' active' : ''}`} onClick={() => navigate('/marketplace')}>
                <div className={`nav-icon-wrapper${isActive('/marketplace') ? ' active' : ''}`}>
                  <img src="/icons/grid-01.svg" alt="marketplace" />
                </div>
                <span className="nav-text">Marketplace</span>
              </button>
              <button className={`nav-item${isActive('/favorites') ? ' active' : ''}`} onClick={() => navigate('/favorites')}>
                <div className={`nav-icon-wrapper${isActive('/favorites') ? ' active' : ''}`}>
                  <img src="/icons/layers-three-02.svg" alt="favorites" />
                </div>
                <span className="nav-text">Favorites</span>
              </button>
            </nav>
          </div>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => toggleSection('projects')}>
              <span className="section-title">Projects</span>
              <img src="/icons/chevron-down.svg" alt="chevron" className={`section-chevron${sections.projects ? '' : ' collapsed'}`} />
            </button>
            {sections.projects && (
              <div className="section-list">
                <button className="section-item" onClick={() => navigate('/projects')}>
                  <div className="section-item-content">
                    <img src="/icons/folder-plus.svg" alt="add" className="section-item-icon" />
                    <span className="section-item-text">Create Project</span>
                  </div>
                </button>
                {projects.map(p => (
                  <button key={p.id} className="section-item" onClick={() => navigate(`/projects/${p.id}`)}>
                    <div className="section-item-content">
                      <img src="/icons/folder-check.svg" alt="project" className="section-item-icon" />
                      <span className="section-item-text">{p.name.length > 22 ? p.name.slice(0, 22) + '...' : p.name}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => toggleSection('recentChats')}>
              <span className="section-title">Recent Chats</span>
              <img src="/icons/chevron-down.svg" alt="chevron" className={`section-chevron${sections.recentChats ? '' : ' collapsed'}`} />
            </button>
            {sections.recentChats && (
              <div className="section-list">
                <button className="section-item" onClick={handleNewChat} disabled={creatingChat}>
                  <div className="section-item-content">
                    <img src="/icons/message-plus-circle.svg" alt="add" className="section-item-icon" />
                    <span className="section-item-text">Start new chat</span>
                  </div>
                </button>
                {chats.map(c => (
                  <button key={c.id} className="section-item" onClick={() => navigate(`/chats/${c.id}`)}>
                    <div className="section-item-content">
                      <img src="/icons/message-circle-01.svg" alt="chat" className="section-item-icon" />
                      <span className="section-item-text">{c.title.length > 22 ? c.title.slice(0, 22) + '...' : c.title}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => toggleSection('archives')}>
              <span className="section-title">Archives</span>
              <img src="/icons/chevron-down.svg" alt="chevron" className={`section-chevron${sections.archives ? '' : ' collapsed'}`} style={{ transform: sections.archives ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </button>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar-wrapper">
              <div className="user-avatar" />
              <span className="user-status" />
            </div>
            <div className="user-info">
              <span className="user-name">Matthew Hogger</span>
              <span className="user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="main-inner">{children}</div>
        <footer className="page-footer">
          <span className="copyright">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}