import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { get_projects, get_chats, create_chat } from '../api-client';
import type { Project, Chat } from '../types';
export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivesOpen, setArchivesOpen] = useState(false);
  const [recentProjects, setRecentProjects] = useState<Project[]>([]);
  const [recentChats, setRecentChats] = useState<Chat[]>([]);
  useEffect(() => {
    const loadData = async () => {
      try {
        const [projRes, chatRes] = await Promise.all([
          get_projects({ page_size: 3, sort_by: 'updated_at', order: 'desc' }),
          get_chats({ page_size: 3, is_archived: false, sort_by: 'updated_at', order: 'desc' }),
        ]);
        setRecentProjects(projRes.items);
        setRecentChats(chatRes.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadData();
  }, []);
  const handleNewChat = async () => {
    try {
      const chat = await create_chat({ title: 'New Chat' });
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      console.error(e);
    }
  };
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src="/icons/group-2061-3.svg" alt="Logo" className="header-logo-icon" />
          <span className="header-logo-text">
            <span>RE</span><span>INVENTION.AI</span>
          </span>
        </div>
        <div className="header-actions">
          <button className="header-action-btn" title="Search">
            <img src="/icons/search-lg.svg" alt="Search" style={{ width: '20px', height: '20px' }} />
          </button>
          <button className="header-action-btn" title="Theme">
            <img src="/icons/moon-01.svg" alt="Theme" style={{ width: '20px', height: '20px' }} />
          </button>
          <button className="header-action-btn" title="Notifications">
            <img src="/icons/bell-01.svg" alt="Notifications" style={{ width: '20px', height: '20px' }} />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <nav className="sidebar-nav">
            <NavLink to="/dashboard" className={`sidebar-nav-item ${isActive('/dashboard') ? 'active' : ''}`}>
              <div className={`sidebar-nav-icon ${isActive('/dashboard') ? 'active' : ''}`}>
                <img src="/icons/stars-01.svg" alt="AI Starters" style={{ width: '22px', height: '22px' }} />
              </div>
              <span>AI Starters</span>
            </NavLink>
            <NavLink to="/dashboard" className={`sidebar-nav-item ${location.pathname === '/dashboard-home' ? 'active' : ''}`}>
              <div className="sidebar-nav-icon">
                <img src="/icons/home-05.svg" alt="Dashboard" style={{ width: '22px', height: '22px' }} />
              </div>
              <span>Dashboard</span>
            </NavLink>
            <NavLink to="/worklist" className={`sidebar-nav-item ${isActive('/worklist') ? 'active' : ''}`}>
              <div className="sidebar-nav-icon">
                <img src="/icons/clipboard-check.svg" alt="Worklist" style={{ width: '22px', height: '22px' }} />
              </div>
              <span>Worklist</span>
            </NavLink>
            <NavLink to="/marketplace" className={`sidebar-nav-item ${isActive('/marketplace') ? 'active' : ''}`}>
              <div className="sidebar-nav-icon">
                <img src="/icons/grid-01.svg" alt="Marketplace" style={{ width: '22px', height: '22px' }} />
              </div>
              <span>Marketplace</span>
            </NavLink>
            <NavLink to="/favorites" className={`sidebar-nav-item ${isActive('/favorites') ? 'active' : ''}`}>
              <div className="sidebar-nav-icon">
                <img src="/icons/layers-three-02.svg" alt="Favorites" style={{ width: '22px', height: '22px' }} />
              </div>
              <span>Favorites</span>
            </NavLink>
          </nav>
        </div>
        <div className="sidebar-middle">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span>Projects</span>
              <img src="/icons/chevron-down.svg" alt="Toggle" style={{ width: '16px', height: '16px', transform: projectsOpen ? 'rotate(180deg)' : 'rotate(0deg)' }} />
            </button>
            {projectsOpen && (
              <div className="sidebar-section-list">
                <button className="sidebar-section-item" onClick={() => navigate('/projects')}>
                  <img src="/icons/folder-plus.svg" alt="Create" style={{ width: '14px', height: '14px' }} />
                  <span>Create Project</span>
                </button>
                {recentProjects.length > 0 ? recentProjects.map(p => (
                  <button key={p.id} className="sidebar-section-item" onClick={() => navigate(`/projects/${p.id}`)}>
                    <img src="/icons/folder-check.svg" alt="Project" style={{ width: '14px', height: '14px' }} />
                    <span>{p.name.length > 22 ? p.name.slice(0, 22) + '...' : p.name}</span>
                  </button>
                )) : (
                  <>
                    <button className="sidebar-section-item">
                      <img src="/icons/folder-check.svg" alt="Project" style={{ width: '14px', height: '14px' }} />
                      <span>Technology Reinvention ...</span>
                    </button>
                    <button className="sidebar-section-item">
                      <img src="/icons/folder-check.svg" alt="Project" style={{ width: '14px', height: '14px' }} />
                      <span>Technology Reinvention ...</span>
                    </button>
                    <button className="sidebar-section-item">
                      <img src="/icons/folder-check.svg" alt="Project" style={{ width: '14px', height: '14px' }} />
                      <span>Technology Reinvention ...</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span>Recent Chats</span>
              <img src="/icons/chevron-down.svg" alt="Toggle" style={{ width: '16px', height: '16px', transform: chatsOpen ? 'rotate(0deg)' : 'rotate(180deg)' }} />
            </button>
            {chatsOpen && (
              <div className="sidebar-section-list">
                <button className="sidebar-section-item" onClick={handleNewChat}>
                  <img src="/icons/message-plus-circle.svg" alt="New" style={{ width: '14px', height: '14px' }} />
                  <span>Start new chat</span>
                </button>
                {recentChats.length > 0 ? recentChats.map(c => (
                  <button key={c.id} className="sidebar-section-item" onClick={() => navigate(`/chats/${c.id}`)}>
                    <img src="/icons/message-circle-01.svg" alt="Chat" style={{ width: '14px', height: '14px' }} />
                    <span>{c.title.length > 22 ? c.title.slice(0, 22) + '...' : c.title}</span>
                  </button>
                )) : (
                  <>
                    <button className="sidebar-section-item">
                      <img src="/icons/message-circle-01.svg" alt="Chat" style={{ width: '14px', height: '14px' }} />
                      <span>Technology Reinvention ...</span>
                    </button>
                    <button className="sidebar-section-item">
                      <img src="/icons/message-circle-01.svg" alt="Chat" style={{ width: '14px', height: '14px' }} />
                      <span>Technology Reinvention ...</span>
                    </button>
                    <button className="sidebar-section-item">
                      <img src="/icons/message-circle-01.svg" alt="Chat" style={{ width: '14px', height: '14px' }} />
                      <span>Technology Reinvention ...</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setArchivesOpen(!archivesOpen)}>
              <span>Archives</span>
              <img src="/icons/chevron-down.svg" alt="Toggle" style={{ width: '16px', height: '16px', transform: archivesOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </button>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-avatar">
            <div className="sidebar-user-avatar-img" />
            <span className="sidebar-user-status" />
          </div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">Matthew Hogger</div>
            <div className="sidebar-user-role">Solution Architect</div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}