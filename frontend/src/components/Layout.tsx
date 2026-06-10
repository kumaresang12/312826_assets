import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { get_projects, get_chats, create_chat } from '../api-client';
import type { Project, Chat } from '../types';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivesOpen, setArchivesOpen] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  useEffect(() => {
    const loadData = async () => {
      try {
        const [projectsRes, chatsRes] = await Promise.all([
          get_projects({ page_size: 3 }),
          get_chats({ page_size: 3 })
        ]);
        setProjects(projectsRes.items);
        setChats(chatsRes.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadData();
  }, []);
  const handleNewChat = async () => {
    try {
      const chat = await create_chat({ title: 'New Chat' });
      navigate(`/chat/${chat.id}`);
    } catch (e) {
      console.error(e);
    }
  };
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${import.meta.env.BASE_URL}/icons/group-2061-3.svg`} alt="logo" className="header-logo-icon" />
          <div className="header-logo-text">
            <span>RE</span><span>INVENTION.AI</span>
          </div>
        </div>
        <div className="header-actions">
          <div className="header-action-btn">
            <img src={`${import.meta.env.BASE_URL}/icons/search-lg.svg`} alt="search" />
          </div>
          <div className="header-action-btn">
            <img src={`${import.meta.env.BASE_URL}/icons/moon-01.svg`} alt="theme" />
          </div>
          <div className="header-action-btn">
            <img src={`${import.meta.env.BASE_URL}/icons/bell-01.svg`} alt="notifications" />
            <div className="notification-badge" />
          </div>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <nav className="sidebar-nav">
              <div className={`sidebar-nav-item`} onClick={() => navigate('/dashboard')}>
                <div className={`sidebar-nav-item-icon ${isActive('/dashboard') ? 'active' : ''}`}>
                  <img src={`${import.meta.env.BASE_URL}/icons/stars-01.svg`} alt="ai starters" style={{ width: 22, height: 22 }} />
                </div>
                <span className={`sidebar-nav-item-text ${isActive('/dashboard') ? 'active' : ''}`}>AI Starters</span>
              </div>
              <div className={`sidebar-nav-item`} onClick={() => navigate('/dashboard')}>
                <div className="sidebar-nav-item-icon">
                  <img src={`${import.meta.env.BASE_URL}/icons/home-05.svg`} alt="dashboard" style={{ width: 22, height: 22 }} />
                </div>
                <span className="sidebar-nav-item-text">Dashboard</span>
              </div>
              <div className={`sidebar-nav-item`} onClick={() => navigate('/worklist')}>
                <div className="sidebar-nav-item-icon">
                  <img src={`${import.meta.env.BASE_URL}/icons/clipboard-check.svg`} alt="worklist" style={{ width: 22, height: 22 }} />
                </div>
                <span className="sidebar-nav-item-text">Worklist</span>
              </div>
              <div className={`sidebar-nav-item`} onClick={() => navigate('/marketplace')}>
                <div className="sidebar-nav-item-icon">
                  <img src={`${import.meta.env.BASE_URL}/icons/grid-01.svg`} alt="marketplace" style={{ width: 22, height: 22 }} />
                </div>
                <span className="sidebar-nav-item-text">Marketplace</span>
              </div>
              <div className={`sidebar-nav-item`} onClick={() => navigate('/favorites')}>
                <div className="sidebar-nav-item-icon">
                  <img src={`${import.meta.env.BASE_URL}/icons/layers-three-02.svg`} alt="favorites" style={{ width: 22, height: 22 }} />
                </div>
                <span className="sidebar-nav-item-text">Favorites</span>
              </div>
            </nav>
          </div>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-section">
            <div className="sidebar-divider" />
            <div className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span className="sidebar-section-title">Projects</span>
              <img src={`${import.meta.env.BASE_URL}/icons/chevron-down.svg`} alt="toggle" className="sidebar-section-toggle" style={{ transform: projectsOpen ? 'rotate(0)' : 'rotate(-90deg)' }} />
            </div>
            {projectsOpen && (
              <div className="sidebar-section-list">
                <div className="sidebar-section-item" onClick={() => navigate('/projects')}>
                  <img src={`${import.meta.env.BASE_URL}/icons/folder-plus.svg`} alt="create" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Create Project</span>
                </div>
                {projects.map(p => (
                  <div key={p.id} className="sidebar-section-item" onClick={() => navigate(`/projects/${p.id}`)}>
                    <img src={`${import.meta.env.BASE_URL}/icons/folder-check.svg`} alt="project" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">{p.name.length > 22 ? p.name.slice(0, 22) + '...' : p.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-section">
            <div className="sidebar-divider" />
            <div className="sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span className="sidebar-section-title">Recent Chats</span>
              <img src={`${import.meta.env.BASE_URL}/icons/chevron-down.svg`} alt="toggle" className="sidebar-section-toggle" style={{ transform: chatsOpen ? 'rotate(0)' : 'rotate(-90deg)' }} />
            </div>
            {chatsOpen && (
              <div className="sidebar-section-list">
                <div className="sidebar-section-item" onClick={handleNewChat}>
                  <img src={`${import.meta.env.BASE_URL}/icons/message-plus-circle.svg`} alt="new" className="sidebar-section-item-icon" />
                  <span className="sidebar-section-item-text">Start new chat</span>
                </div>
                {chats.map(c => (
                  <div key={c.id} className="sidebar-section-item" onClick={() => navigate(`/chat/${c.id}`)}>
                    <img src={`${import.meta.env.BASE_URL}/icons/message-circle-01.svg`} alt="chat" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">{c.title.length > 22 ? c.title.slice(0, 22) + '...' : c.title}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-section">
            <div className="sidebar-divider" />
            <div className="sidebar-section-header" onClick={() => setArchivesOpen(!archivesOpen)}>
              <span className="sidebar-section-title">Archives</span>
              <img src={`${import.meta.env.BASE_URL}/icons/chevron-down.svg`} alt="toggle" className="sidebar-section-toggle" style={{ transform: archivesOpen ? 'rotate(0)' : 'rotate(-90deg)' }} />
            </div>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">
              <div className="sidebar-user-avatar-img" />
              <div className="sidebar-user-status" />
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">Matthew Hogger</span>
              <span className="sidebar-user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="page-container">
          {children}
        </div>
      </main>
    </div>
  );
}