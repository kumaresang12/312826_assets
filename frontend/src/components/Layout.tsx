import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BASE, create_chat, list_chats, list_projects } from '../api-client';
import type { Chat, Project } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  variant?: 'default' | 'ai-starters';
}

const Layout: React.FC<LayoutProps> = ({ children, variant = 'default' }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(false);
  const [recentProjects, setRecentProjects] = useState<Project[]>([]);
  const [recentChats, setRecentChats] = useState<Chat[]>([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [projectsRes, chatsRes] = await Promise.all([
          list_projects({ page_size: 3 }),
          list_chats({ page_size: 3 })
        ]);
        setRecentProjects(projectsRes.items);
        setRecentChats(chatsRes.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadData();
  }, []);

  const handleNewChat = async () => {
    try {
      const chat = await create_chat();
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      console.error(e);
    }
  };

  const isActive = (path: string) => location.pathname === path;

  if (variant === 'ai-starters') {
    return (
      <div className="app-container">
        <header className="header header-ai-starters">
          <div className="header-brand-ai-starters">
            <div className="header-brand-logo-circle">
              <div className="header-brand-logo-inner" />
            </div>
            <span className="header-brand-text-ai">
              <span>RE</span><span>INVENTION.AI</span>
            </span>
          </div>
          <div className="header-actions">
            <button className="header-action-btn" type="button">
              <img src={`${BASE}/icons/search-lg.svg`} alt="Search" style={{ width: 20, height: 20 }} />
            </button>
            <button className="header-action-btn" type="button">
              <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" style={{ width: 20, height: 20 }} />
            </button>
            <button className="header-action-btn" type="button" style={{ position: 'relative' }}>
              <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" style={{ width: 20, height: 20 }} />
              <span className="notification-badge" />
            </button>
          </div>
        </header>
        <aside className="sidebar">
          <div className="sidebar-top">
            <button className="sidebar-nav-row" onClick={() => navigate('/ai-starters')} type="button">
              <div className={`sidebar-nav-icon-wrapper ${isActive('/ai-starters') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/stars-01.svg`} alt="AI Starters" style={{ width: 22, height: 22, filter: isActive('/ai-starters') ? 'brightness(0) invert(1)' : 'none' }} />
              </div>
              <span className={`sidebar-nav-text ${isActive('/ai-starters') ? 'active' : ''}`}>AI Starters</span>
            </button>
          </div>
          <div className="sidebar-menus">
            <button className="sidebar-nav-row" onClick={() => navigate('/dashboard')} type="button" style={{ padding: 0 }}>
              <img src={`${BASE}/icons/home-05.svg`} alt="Dashboard" className="sidebar-menu-icon" />
            </button>
            <button className="sidebar-nav-row" onClick={() => navigate('/worklist')} type="button" style={{ padding: 0 }}>
              <img src={`${BASE}/icons/clipboard-check.svg`} alt="Worklist" className="sidebar-menu-icon" />
            </button>
            <button className="sidebar-nav-row" onClick={() => navigate('/marketplace')} type="button" style={{ padding: 0 }}>
              <img src={`${BASE}/icons/grid-01.svg`} alt="Marketplace" className="sidebar-menu-icon" />
            </button>
            <button className="sidebar-nav-row" onClick={() => navigate('/projects')} type="button" style={{ padding: 0 }}>
              <img src={`${BASE}/icons/layers-three-02.svg`} alt="Projects" className="sidebar-menu-icon" />
            </button>
          </div>
          <nav className="sidebar-nav" style={{ marginTop: 16 }}>
            <div style={{ padding: '0 18px' }}>
              <span className="sidebar-nav-text" style={{ fontSize: 14, fontWeight: 400, color: '#74777A', marginLeft: 46, lineHeight: '15px', display: 'block', marginTop: 6 }}>Dashboard</span>
              <span className="sidebar-nav-text" style={{ fontSize: 14, fontWeight: 400, color: '#74777A', marginLeft: 46, lineHeight: '15px', display: 'block', marginTop: 22 }}>Worklist</span>
              <span className="sidebar-nav-text" style={{ fontSize: 14, fontWeight: 400, color: '#74777A', marginLeft: 46, lineHeight: '15px', display: 'block', marginTop: 22 }}>Marketplace</span>
              <span className="sidebar-nav-text" style={{ fontSize: 14, fontWeight: 400, color: '#74777A', marginLeft: 46, lineHeight: '15px', display: 'block', marginTop: 22 }}>Favorites</span>
            </div>
          </nav>
          <div className="sidebar-middle">
            <div className="sidebar-middle-content">
              <div className="sidebar-divider" style={{ margin: '12px 1px' }} />
              <div className="sidebar-section">
                <button className="sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)} type="button">
                  <span className="sidebar-section-title">Projects</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="Toggle" className="sidebar-section-toggle" style={{ transform: projectsExpanded ? 'rotate(180deg)' : 'rotate(0deg)', width: 16, height: 16 }} />
                </button>
                {projectsExpanded && (
                  <div className="sidebar-section-list">
                    <button className="sidebar-section-item" type="button">
                      <img src={`${BASE}/icons/folder-plus.svg`} alt="Create" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Create Project</span>
                    </button>
                    {recentProjects.length > 0 ? recentProjects.map((project) => (
                      <button key={project.id} className="sidebar-section-item" onClick={() => navigate(`/projects/${project.id}`)} type="button">
                        <img src={`${BASE}/icons/folder-check.svg`} alt="Project" className="sidebar-section-item-icon" />
                        <span className="sidebar-section-item-text">{project.name.length > 22 ? project.name.slice(0, 22) + '...' : project.name}</span>
                      </button>
                    )) : (
                      <>
                        <button className="sidebar-section-item" type="button">
                          <img src={`${BASE}/icons/folder-check.svg`} alt="Project" className="sidebar-section-item-icon" />
                          <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                        </button>
                        <button className="sidebar-section-item" type="button">
                          <img src={`${BASE}/icons/folder-check.svg`} alt="Project" className="sidebar-section-item-icon" />
                          <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                        </button>
                        <button className="sidebar-section-item" type="button">
                          <img src={`${BASE}/icons/folder-check.svg`} alt="Project" className="sidebar-section-item-icon" />
                          <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
              <div className="sidebar-divider" style={{ margin: '12px 1px' }} />
              <div className="sidebar-section">
                <button className="sidebar-section-header" onClick={() => setChatsExpanded(!chatsExpanded)} type="button">
                  <span className="sidebar-section-title">Recent Chats</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="Toggle" className="sidebar-section-toggle" style={{ transform: chatsExpanded ? 'rotate(0deg)' : 'rotate(180deg)', width: 16, height: 16 }} />
                </button>
                {chatsExpanded && (
                  <div className="sidebar-section-list">
                    <button className="sidebar-section-item" onClick={handleNewChat} type="button">
                      <img src={`${BASE}/icons/message-plus-circle.svg`} alt="New" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">Start new chat</span>
                    </button>
                    {recentChats.length > 0 ? recentChats.map((chat) => (
                      <button key={chat.id} className="sidebar-section-item" onClick={() => navigate(`/chats/${chat.id}`)} type="button">
                        <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" className="sidebar-section-item-icon" />
                        <span className="sidebar-section-item-text">{chat.title.length > 22 ? chat.title.slice(0, 22) + '...' : chat.title}</span>
                      </button>
                    )) : (
                      <>
                        <button className="sidebar-section-item" type="button">
                          <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" className="sidebar-section-item-icon" />
                          <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                        </button>
                        <button className="sidebar-section-item" type="button">
                          <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" className="sidebar-section-item-icon" />
                          <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                        </button>
                        <button className="sidebar-section-item" type="button">
                          <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" className="sidebar-section-item-icon" />
                          <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
              <div className="sidebar-divider" style={{ margin: '0 1px' }} />
              <div className="sidebar-section">
                <button className="sidebar-section-header" onClick={() => setArchivesExpanded(!archivesExpanded)} type="button">
                  <span className="sidebar-section-title">Archives</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="Toggle" className="sidebar-section-toggle" style={{ transform: archivesExpanded ? 'rotate(0deg)' : 'rotate(-90deg)', width: 16, height: 16 }} />
                </button>
              </div>
            </div>
          </div>
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">
              <span className="sidebar-user-status" />
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">Matthew Hogger</span>
              <span className="sidebar-user-role">Solution Architect</span>
            </div>
          </div>
        </aside>
        <main className="main-content" style={{ marginLeft: 230, marginTop: 72 }}>
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="app-container">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/header-1.svg`} alt="Logo" className="header-logo-icon" />
          <img src={`${BASE}/icons/header-2.svg`} alt="Divider" className="header-divider" />
          <div className="header-brand">
            <img src={`${BASE}/icons/header.svg`} alt="Brand Icon" className="header-brand-icon" />
            <div className="header-brand-text">
              <img src={`${BASE}/icons/reinvention-ai-13.svg`} alt="R" style={{ width: 12, height: 16 }} />
              <img src={`${BASE}/icons/reinvention-ai-12.svg`} alt="E" style={{ width: 10, height: 16 }} />
              <img src={`${BASE}/icons/reinvention-ai.svg`} alt="I" style={{ width: 1, height: 16 }} />
              <img src={`${BASE}/icons/reinvention-ai-9.svg`} alt="N" style={{ width: 13, height: 16 }} />
              <img src={`${BASE}/icons/reinvention-ai-7.svg`} alt="V" style={{ width: 13, height: 16 }} />
              <img src={`${BASE}/icons/reinvention-ai-8.svg`} alt="E" style={{ width: 10, height: 16 }} />
              <img src={`${BASE}/icons/reinvention-ai-6.svg`} alt="N" style={{ width: 12, height: 16 }} />
              <img src={`${BASE}/icons/reinvention-ai.svg`} alt="T" style={{ width: 1, height: 16 }} />
              <img src={`${BASE}/icons/reinvention-ai-4.svg`} alt="I" style={{ width: 14, height: 17 }} />
              <img src={`${BASE}/icons/reinvention-ai-3.svg`} alt="O" style={{ width: 13, height: 16 }} />
              <img src={`${BASE}/icons/reinvention-ai-2.svg`} alt="N" style={{ width: 2, height: 2 }} />
              <img src={`${BASE}/icons/reinvention-ai-1.svg`} alt="." style={{ width: 13, height: 16 }} />
              <img src={`${BASE}/icons/reinvention-ai.svg`} alt="A" style={{ width: 1, height: 16 }} />
            </div>
          </div>
        </div>
        <div className="header-actions">
          <button className="header-action-btn" type="button">
            <img src={`${BASE}/icons/button-18.svg`} alt="Search" />
          </button>
          <button className="header-action-btn" type="button">
            <img src={`${BASE}/icons/button-19.svg`} alt="Theme" />
          </button>
          <button className="header-action-btn" type="button">
            <img src={`${BASE}/icons/button-20.svg`} alt="Notifications" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <button className="sidebar-new-chat" onClick={handleNewChat} type="button">
            <div className="sidebar-new-chat-icon">
              <img src={`${BASE}/icons/background.svg`} alt="AI" style={{ width: 34, height: 34, borderRadius: '50%' }} />
            </div>
            <span className="sidebar-new-chat-text">New Chat</span>
          </button>
        </div>
        <nav className="sidebar-nav">
          <button className="sidebar-nav-item" onClick={() => navigate('/dashboard')} type="button">
            <div className={`sidebar-nav-icon ${isActive('/dashboard') ? 'active' : ''}`}>
              <img src={`${BASE}/icons/container-3.svg`} alt="Dashboard" />
            </div>
            <span className={`sidebar-nav-text ${isActive('/dashboard') ? 'active' : ''}`}>Dashboard</span>
          </button>
          <button className="sidebar-nav-item" onClick={() => navigate('/worklist')} type="button">
            <div className={`sidebar-nav-icon ${isActive('/worklist') ? 'active' : ''}`}>
              <img src={`${BASE}/icons/background.svg`} alt="Worklist" />
            </div>
            <span className={`sidebar-nav-text ${isActive('/worklist') ? 'active' : ''}`}>Worklist</span>
          </button>
          <button className="sidebar-nav-item" onClick={() => navigate('/marketplace')} type="button">
            <div className={`sidebar-nav-icon ${isActive('/marketplace') ? 'active' : ''}`}>
              <img src={`${BASE}/icons/container-4.svg`} alt="Marketplace" />
            </div>
            <span className={`sidebar-nav-text ${isActive('/marketplace') ? 'active' : ''}`}>Marketplace</span>
          </button>
          <button className="sidebar-nav-item" onClick={() => navigate('/projects')} type="button">
            <div className={`sidebar-nav-icon ${isActive('/projects') ? 'active' : ''}`}>
              <img src={`${BASE}/icons/container-5.svg`} alt="Projects" />
            </div>
            <span className={`sidebar-nav-text ${isActive('/projects') ? 'active' : ''}`}>Projects</span>
          </button>
          <button className="sidebar-nav-item" onClick={() => navigate('/favorites')} type="button">
            <div className={`sidebar-nav-icon ${isActive('/favorites') ? 'active' : ''}`}>
              <img src={`${BASE}/icons/container-6.svg`} alt="Favorites" />
            </div>
            <span className={`sidebar-nav-text ${isActive('/favorites') ? 'active' : ''}`}>Favorites</span>
          </button>
        </nav>
        <div className="sidebar-middle">
          <div className="sidebar-middle-content">
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)} type="button">
                <span className="sidebar-section-title">Projects</span>
                <img src={`${BASE}/icons/button-21.svg`} alt="Toggle" className="sidebar-section-toggle" style={{ transform: projectsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
              </button>
              {projectsExpanded && (
                <div className="sidebar-section-list">
                  <button className="sidebar-section-item" type="button">
                    <img src={`${BASE}/icons/button-22.svg`} alt="Create" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Create Project</span>
                  </button>
                  {recentProjects.map((project) => (
                    <button key={project.id} className="sidebar-section-item" onClick={() => navigate(`/projects/${project.id}`)} type="button">
                      <img src={`${BASE}/icons/button-23.svg`} alt="Project" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">{project.name.length > 18 ? project.name.slice(0, 18) + '…' : project.name}</span>
                      <div className="sidebar-section-item-actions">
                        <img src={`${BASE}/icons/container-7.svg`} alt="Expand" className="sidebar-section-item-expand" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setChatsExpanded(!chatsExpanded)} type="button">
                <span className="sidebar-section-title">Recent Chats</span>
                <img src={`${BASE}/icons/button-21.svg`} alt="Toggle" className="sidebar-section-toggle" style={{ transform: chatsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
              </button>
              {chatsExpanded && (
                <div className="sidebar-section-list">
                  <button className="sidebar-section-item" onClick={handleNewChat} type="button">
                    <img src={`${BASE}/icons/button-27.svg`} alt="New" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Start new chat</span>
                  </button>
                  {recentChats.map((chat) => (
                    <button key={chat.id} className="sidebar-section-item" onClick={() => navigate(`/chats/${chat.id}`)} type="button">
                      <img src={`${BASE}/icons/button-28.svg`} alt="Chat" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">{chat.title.length > 18 ? chat.title.slice(0, 18) + '…' : chat.title}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setArchivesExpanded(!archivesExpanded)} type="button">
                <span className="sidebar-section-title">Archives</span>
                <img src={`${BASE}/icons/button-31.svg`} alt="Toggle" className="sidebar-section-toggle" style={{ transform: archivesExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }} />
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-avatar">
            <img src={`${BASE}/icons/image-fill.svg`} alt="Avatar" />
            <span className="sidebar-user-status" />
          </div>
          <div className="sidebar-user-info">
            <span className="sidebar-user-name">Matthew Hogger</span>
            <span className="sidebar-user-role">Solution Architect</span>
          </div>
        </div>
      </aside>
      <main className="main-content">
        {children}
      </main>
      <button className="floating-chat-btn" onClick={handleNewChat} type="button">
        <img src={`${BASE}/icons/background.svg`} alt="AI Chat" />
      </button>
    </div>
  );
};

export default Layout;