import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { BASE, get_projects, get_chats, create_chat } from '../api-client';
import type { ProjectResponse, ChatResponse } from '../types';
export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivesOpen, setArchivesOpen] = useState(false);
  const [recentProjects, setRecentProjects] = useState<ProjectResponse[]>([]);
  const [recentChats, setRecentChats] = useState<ChatResponse[]>([]);
  useEffect(() => {
    const loadData = async () => {
      try {
        const [projectsRes, chatsRes] = await Promise.all([
          get_projects({ page_size: 3 }),
          get_chats({ is_archived: false, page_size: 3 })
        ]);
        setRecentProjects(projectsRes.items);
        setRecentChats(chatsRes.items);
      } catch (e) {
        console.error('Failed to load sidebar data:', e);
      }
    };
    loadData();
  }, []);
  const handleNewChat = async () => {
    try {
      const chat = await create_chat({ title: 'New Chat' });
      navigate(`/chat/${chat.id}`);
    } catch (e) {
      console.error('Failed to create chat:', e);
    }
  };
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/group-2061-3.svg`} alt="Logo" style={{ width: 24, height: 24 }} />
          <span className="header-logo-text">
            <span className="re">RE</span>
            <span className="rest">INVENTION.AI</span>
          </span>
        </div>
        <div className="header-actions">
          <button className="header-action-btn" title="Search">
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-action-btn" title="Theme">
            <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-action-btn" title="Notifications">
            <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" style={{ width: 20, height: 20 }} />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="sidebar-new-chat">
            <button className="sidebar-new-chat-btn" onClick={handleNewChat}>
              <div className="sidebar-new-chat-icon">
                <img src={`${BASE}/icons/stars-01.svg`} alt="" style={{ width: 22, height: 22 }} />
              </div>
              <span className="sidebar-new-chat-text">AI Starters</span>
            </button>
          </div>
          <nav className="sidebar-nav">
            <NavLink to="/dashboard" className="nav-item">
              <div className={`nav-item-icon ${isActive('/dashboard') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/home-05.svg`} alt="Dashboard" style={{ width: 22, height: 22 }} />
              </div>
              <span className={`nav-item-text ${isActive('/dashboard') ? 'active' : ''}`}>Dashboard</span>
            </NavLink>
            <NavLink to="/worklist" className="nav-item">
              <div className={`nav-item-icon ${isActive('/worklist') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/clipboard-check.svg`} alt="Worklist" style={{ width: 22, height: 22 }} />
              </div>
              <span className={`nav-item-text ${isActive('/worklist') ? 'active' : ''}`}>Worklist</span>
            </NavLink>
            <NavLink to="/marketplace" className="nav-item">
              <div className={`nav-item-icon ${isActive('/marketplace') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/grid-01.svg`} alt="Marketplace" style={{ width: 22, height: 22 }} />
              </div>
              <span className={`nav-item-text ${isActive('/marketplace') ? 'active' : ''}`}>Marketplace</span>
            </NavLink>
            <NavLink to="/favorites" className="nav-item">
              <div className={`nav-item-icon ${isActive('/favorites') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/layers-three-02.svg`} alt="Favorites" style={{ width: 22, height: 22 }} />
              </div>
              <span className={`nav-item-text ${isActive('/favorites') ? 'active' : ''}`}>Favorites</span>
            </NavLink>
          </nav>
        </div>
        <div className="sidebar-content">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span className="sidebar-section-title">Projects</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="" className="sidebar-section-chevron" style={{ transform: projectsOpen ? 'rotate(180deg)' : 'rotate(0deg)', width: 16, height: 16 }} />
            </button>
            {projectsOpen && (
              <div className="sidebar-section-list">
                <button className="sidebar-list-item" onClick={() => navigate('/projects')}>
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/folder-plus.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Create Project</span>
                  </div>
                </button>
                {recentProjects.map(project => (
                  <button key={project.id} className="sidebar-list-item" onClick={() => navigate(`/projects/${project.id}`)}>
                    <div className="sidebar-list-item-content">
                      <img src={`${BASE}/icons/folder-check.svg`} alt="" className="sidebar-list-item-icon" />
                      <span className="sidebar-list-item-text">{project.name.length > 22 ? project.name.slice(0, 22) + '...' : project.name}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span className="sidebar-section-title">Recent Chats</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="" className="sidebar-section-chevron" style={{ transform: chatsOpen ? 'rotate(180deg)' : 'rotate(0deg)', width: 16, height: 16 }} />
            </button>
            {chatsOpen && (
              <div className="sidebar-section-list">
                <button className="sidebar-list-item" onClick={handleNewChat}>
                  <div className="sidebar-list-item-content">
                    <img src={`${BASE}/icons/message-plus-circle.svg`} alt="" className="sidebar-list-item-icon" />
                    <span className="sidebar-list-item-text">Start new chat</span>
                  </div>
                </button>
                {recentChats.map(chat => (
                  <button key={chat.id} className="sidebar-list-item" onClick={() => navigate(`/chat/${chat.id}`)}>
                    <div className="sidebar-list-item-content">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="" className="sidebar-list-item-icon" />
                      <span className="sidebar-list-item-text">{chat.title.length > 22 ? chat.title.slice(0, 22) + '...' : chat.title}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setArchivesOpen(!archivesOpen)}>
              <span className="sidebar-section-title">Archives</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="" className="sidebar-section-chevron" style={{ transform: archivesOpen ? 'rotate(180deg)' : 'rotate(-90deg)', width: 16, height: 16 }} />
            </button>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-content">
            <div className="sidebar-user-avatar">
              <div className="sidebar-user-avatar-placeholder" />
              <span className="sidebar-user-status" />
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">Matthew Hogger</span>
              <span className="sidebar-user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <div className="main-wrapper">
        <main className="main-content">
          <Outlet />
        </main>
        <footer className="main-footer">
          <span className="main-footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </div>
    </div>
  );
}