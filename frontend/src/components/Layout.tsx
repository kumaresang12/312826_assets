import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { get_chats, get_projects, create_chat } from '../api-client';
import type { ChatResponse, ProjectResponse } from '../types';
interface LayoutProps {
  children: React.ReactNode;
}
export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(false);
  const [recentChats, setRecentChats] = useState<ChatResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [creatingChat, setCreatingChat] = useState(false);
  useEffect(() => {
    const loadSidebarData = async () => {
      try {
        const [chatsRes, projectsRes] = await Promise.all([
          get_chats({ page_size: 4 }),
          get_projects({ page_size: 3 })
        ]);
        setRecentChats(chatsRes.items);
        setProjects(projectsRes.items);
      } catch (e) { console.error('Failed to load sidebar data', e); }
    };
    loadSidebarData();
  }, []);
  const handleNewChat = async () => {
    setCreatingChat(true);
    try {
      const chat = await create_chat({});
      navigate(`/chat/${chat.id}`);
    } catch (e) { console.error('Failed to create chat', e); }
    finally { setCreatingChat(false); }
  };
  const isDashboard = location.pathname === '/dashboard' || location.pathname === '/';
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <div className="header-logo-icon" />
          <span className="header-logo-text"><span>RE</span><span>INVENTION.AI</span></span>
        </div>
        <div className="header-actions">
          <button className="header-btn"><img src="/icons/search-lg.svg" alt="Search" style={{ width: 20, height: 20 }} /></button>
          <button className="header-btn"><img src="/icons/moon-01.svg" alt="Theme" style={{ width: 20, height: 20 }} /></button>
          <button className="header-btn">
            <img src="/icons/bell-01.svg" alt="Notifications" style={{ width: 20, height: 20 }} />
            <span className="notification-dot" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <nav className="sidebar-nav" style={{ paddingTop: 25 }}>
            <NavLink to="/dashboard" className={({ isActive }) => `nav-item ${isActive || isDashboard ? 'active' : ''}`}>
              <div className="nav-icon-wrapper"><img src="/icons/stars-01.svg" alt="" style={{ width: 22, height: 22 }} /></div>
              <span>AI Starters</span>
            </NavLink>
            <NavLink to="/worklist" className={({ isActive }) => `nav-item ${isActive && !isDashboard ? 'active' : ''}`} end>
              {({ isActive }) => (
                <>
                  <div className="nav-icon-wrapper" style={isActive && !isDashboard ? {} : undefined}><img src="/icons/home-05.svg" alt="" style={{ width: 22, height: 22 }} /></div>
                  <span>Dashboard</span>
                </>
              )}
            </NavLink>
            <NavLink to="/worklist" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <div className="nav-icon-wrapper"><img src="/icons/clipboard-check.svg" alt="" style={{ width: 22, height: 22 }} /></div>
              <span>Worklist</span>
            </NavLink>
            <NavLink to="/marketplace" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <div className="nav-icon-wrapper"><img src="/icons/grid-01.svg" alt="" style={{ width: 22, height: 22 }} /></div>
              <span>Marketplace</span>
            </NavLink>
            <NavLink to="/projects" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <div className="nav-icon-wrapper"><img src="/icons/layers-three-02.svg" alt="" style={{ width: 22, height: 22 }} /></div>
              <span>Favorites</span>
            </NavLink>
          </nav>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className={`sidebar-section-header ${!projectsExpanded ? 'collapsed' : ''}`} onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span>Projects</span>
              <img src="/icons/chevron-down.svg" alt="" style={{ width: 16, height: 16, transform: projectsExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }} />
            </div>
            {projectsExpanded && (
              <div>
                <div className="sidebar-item" onClick={() => navigate('/projects')}>
                  <img src="/icons/folder-plus.svg" alt="" style={{ width: 14, height: 14 }} />
                  <span>Create Project</span>
                </div>
                {projects.map(p => (
                  <div key={p.id} className="sidebar-item" onClick={() => navigate(`/projects/${p.id}`)}>
                    <img src="/icons/folder-check.svg" alt="" style={{ width: 14, height: 14 }} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name.length > 24 ? p.name.slice(0, 24) + '...' : p.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className={`sidebar-section-header ${!chatsExpanded ? 'collapsed' : ''}`} onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span>Recent Chats</span>
              <img src="/icons/chevron-down.svg" alt="" style={{ width: 16, height: 16, transform: chatsExpanded ? 'rotate(0deg)' : 'rotate(180deg)' }} />
            </div>
            {chatsExpanded && (
              <div>
                <div className="sidebar-item" onClick={handleNewChat}>
                  <img src="/icons/message-plus-circle.svg" alt="" style={{ width: 14, height: 14 }} />
                  <span>{creatingChat ? 'Creating...' : 'Start new chat'}</span>
                </div>
                {recentChats.map(c => (
                  <div key={c.id} className="sidebar-item" onClick={() => navigate(`/chat/${c.id}`)}>
                    <img src="/icons/message-circle-01.svg" alt="" style={{ width: 14, height: 14 }} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{(c.title || 'Technology Reinvention').length > 24 ? (c.title || 'Technology Reinvention').slice(0, 24) + '...' : (c.title || 'Technology Reinvention')}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className={`sidebar-section-header ${!archivesExpanded ? 'collapsed' : ''}`} onClick={() => setArchivesExpanded(!archivesExpanded)}>
              <span>Archives</span>
              <img src="/icons/chevron-down.svg" alt="" style={{ width: 16, height: 16, transform: archivesExpanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </div>
          </div>
        </div>
        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="user-avatar">
              <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Matthew" alt="Avatar" />
              <span className="status-dot" />
            </div>
            <div className="user-info">
              <div className="user-name">Matthew Hogger</div>
              <div className="user-role">Solution Architect</div>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}