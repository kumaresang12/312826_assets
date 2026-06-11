import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE, get_projects, get_chats, create_chat } from '../api-client';
import type { Project, Chat } from '../types';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [creatingChat, setCreatingChat] = useState(false);
  useEffect(() => {
    const loadData = async () => {
      try {
        const [projRes, chatRes] = await Promise.all([
          get_projects({ page_size: 3 }),
          get_chats({ page_size: 3 })
        ]);
        setProjects(projRes.items);
        setChats(chatRes.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadData();
  }, []);
  const handleCreateChat = async () => {
    setCreatingChat(true);
    try {
      await create_chat({});
      const chatRes = await get_chats({ page_size: 3 });
      setChats(chatRes.items);
    } catch (e) {
      console.error(e);
    } finally {
      setCreatingChat(false);
    }
  };
  const isActive = (path: string) => location.pathname === path;
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <div className="header-logo-group">
            <img src={`${BASE}/icons/vector-14.svg`} alt="Logo" className="header-logo-icon" />
            <div className="header-logo-divider" />
            <img src={`${BASE}/icons/group-2061.svg`} alt="Orb" className="header-logo-orb" />
          </div>
          <div className="header-logo-text">
            <img src={`${BASE}/icons/vector-13.svg`} alt="R" style={{ height: '16px', marginRight: '0' }} />
            <img src={`${BASE}/icons/vector-12.svg`} alt="E" style={{ height: '16px', marginRight: '0' }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ height: '16px', marginRight: '0' }} />
            <img src={`${BASE}/icons/vector-7.svg`} alt="N" style={{ height: '16px', marginRight: '0' }} />
            <img src={`${BASE}/icons/vector-9.svg`} alt="V" style={{ height: '16px', marginRight: '0' }} />
            <img src={`${BASE}/icons/vector-8.svg`} alt="E" style={{ height: '16px', marginRight: '0' }} />
            <img src={`${BASE}/icons/vector-7.svg`} alt="N" style={{ height: '16px', marginRight: '0' }} />
            <img src={`${BASE}/icons/vector-6.svg`} alt="T" style={{ height: '16px', marginRight: '0' }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ height: '16px', marginRight: '0' }} />
            <img src={`${BASE}/icons/vector-4.svg`} alt="O" style={{ height: '17px', marginRight: '0' }} />
            <img src={`${BASE}/icons/vector-3.svg`} alt="N" style={{ height: '16px', marginRight: '0' }} />
            <img src={`${BASE}/icons/vector-2.svg`} alt="." style={{ height: '2px', marginRight: '0' }} />
            <img src={`${BASE}/icons/vector-1.svg`} alt="A" style={{ height: '16px', marginRight: '0' }} />
            <img src={`${BASE}/icons/vector.svg`} alt="I" style={{ height: '16px' }} />
          </div>
        </div>
        <div className="header-actions">
          <button className="header-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-21.svg`} alt="Search" />
          </button>
          <button className="header-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-22.svg`} alt="Theme" />
          </button>
          <button className="header-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/svg-23.svg`} alt="Notifications" />
            <span className="notification-dot"></span>
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-content">
          <div className="sidebar-top">
            <button className="sidebar-new-chat" onClick={() => navigate('/')}>
              <div className="sidebar-new-chat-icon">
                <img src={`${BASE}/icons/group-2061.svg`} alt="AI" style={{ width: '34px', height: '34px' }} />
              </div>
              <span>New Chat</span>
            </button>
          </div>
          <div className="sidebar-nav" style={{ marginTop: '20px' }}>
            <button className={`sidebar-nav-item ${isActive('/dashboard') ? 'active' : ''}`} onClick={() => navigate('/dashboard')}>
              <div className={`sidebar-nav-item-icon ${isActive('/dashboard') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-24.svg`} alt="Dashboard" />
              </div>
              <span>Dashboard</span>
            </button>
            <button className={`sidebar-nav-item ${isActive('/worklist') ? 'active' : ''}`} onClick={() => navigate('/worklist')}>
              <div className={`sidebar-nav-item-icon ${isActive('/worklist') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-25.svg`} alt="Worklist" />
              </div>
              <span>Worklist</span>
            </button>
            <button className={`sidebar-nav-item ${isActive('/marketplace') ? 'active' : ''}`} onClick={() => navigate('/marketplace')}>
              <div className={`sidebar-nav-item-icon ${isActive('/marketplace') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-26.svg`} alt="Marketplace" />
              </div>
              <span>Marketplace</span>
            </button>
            <button className={`sidebar-nav-item ${isActive('/projects') ? 'active' : ''}`} onClick={() => navigate('/projects')}>
              <div className={`sidebar-nav-item-icon ${isActive('/projects') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-27.svg`} alt="Projects" />
              </div>
              <span>Projects</span>
            </button>
            <button className={`sidebar-nav-item ${isActive('/favorites') ? 'active' : ''}`} onClick={() => navigate('/favorites')}>
              <div className={`sidebar-nav-item-icon ${isActive('/favorites') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/svg-28.svg`} alt="Favorites" />
              </div>
              <span>Favorites</span>
            </button>
          </div>
          <div className="sidebar-sections">
            <div className="sidebar-sections-inner">
              <div className="sidebar-divider" />
              <div className="sidebar-section">
                <button className="sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
                  <span>Projects</span>
                  <img src={`${BASE}/icons/svg-29.svg`} alt="Toggle" style={{ transform: projectsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
                </button>
                {projectsExpanded && (
                  <div className="sidebar-section-list">
                    <button className="sidebar-item" onClick={() => navigate('/projects')}>
                      <img src={`${BASE}/icons/svg-30.svg`} alt="Create" />
                      <span>Create Project</span>
                    </button>
                    {projects.map(p => (
                      <button key={p.id} className="sidebar-item" onClick={() => navigate(`/projects/${p.id}`)}>
                        <div className="sidebar-item-with-chevron">
                          <div className="sidebar-item-left">
                            <img src={`${BASE}/icons/svg-31.svg`} alt="Project" />
                            <span>{p.name.length > 18 ? p.name.slice(0, 18) + '…' : p.name}</span>
                          </div>
                          <div className="sidebar-item-chevron">
                            <img src={`${BASE}/icons/svg-32.svg`} alt="Expand" style={{ transform: 'rotate(3.1deg)' }} />
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="sidebar-divider" />
              <div className="sidebar-section">
                <button className="sidebar-section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
                  <span>Recent Chats</span>
                  <img src={`${BASE}/icons/svg-29.svg`} alt="Toggle" style={{ transform: chatsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
                </button>
                {chatsExpanded && (
                  <div className="sidebar-section-list">
                    <button className="sidebar-item" onClick={handleCreateChat} disabled={creatingChat}>
                      <img src={`${BASE}/icons/svg-39.svg`} alt="New Chat" />
                      <span>{creatingChat ? 'Creating...' : 'Start new chat'}</span>
                    </button>
                    {chats.map(c => (
                      <button key={c.id} className="sidebar-item" onClick={() => {}}>
                        <img src={`${BASE}/icons/svg-40.svg`} alt="Chat" />
                        <span>{c.title && c.title.length > 18 ? c.title.slice(0, 18) + '…' : (c.title || 'Untitled Chat')}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="sidebar-divider" />
              <div className="sidebar-archives">
                <button className="sidebar-archives-header" onClick={() => setArchivesExpanded(!archivesExpanded)}>
                  <span>Archives</span>
                  <img src={`${BASE}/icons/svg-46.svg`} alt="Toggle" style={{ transform: archivesExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }} />
                </button>
              </div>
            </div>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-content" onClick={() => {}}>
            <div className="user-avatar">
              <span className="user-avatar-status"></span>
            </div>
            <div className="user-info">
              <span className="user-name">Matthew Hogger</span>
              <span className="user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="page-container">
          {children}
        </div>
      </main>
      <div className="footer">© 2026 Accenture. All rights reserved.</div>
      <button className="fab-chat" onClick={() => {}}>
        <img src={`${BASE}/icons/group-2061.svg`} alt="AI Chat" />
      </button>
    </div>
  );
}