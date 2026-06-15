import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { BASE, get_current_user, get_chats, get_projects, create_chat } from '../api-client';
import type { User, Chat, Project } from '../types';

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [chats, setChats] = useState<Chat[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivesOpen, setArchivesOpen] = useState(false);

  useEffect(() => {
    get_current_user().then(setUser).catch(() => {});
    get_chats({ page_size: 4 }).then(r => setChats(r.items)).catch(() => {});
    get_projects({ page_size: 3 }).then(r => setProjects(r.items)).catch(() => {});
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
      <aside className="sidebar">
        <div className="sidebar-top">
          <NavLink to="/ai-starters" className={`nav-item ${isActive('/ai-starters') ? 'active' : ''}`} style={{ marginBottom: 16 }}>
            <div className="sidebar-new-chat-avatar">
              <img src={`${BASE}/icons/stars-01.svg`} alt="AI Starters" style={{ width: 22, height: 22, filter: 'brightness(0) invert(1)' }} />
            </div>
            <span className="sidebar-new-chat-text">AI Starters</span>
          </NavLink>
        </div>
        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={`nav-item ${isActive('/dashboard') ? 'active' : ''}`}>
            <div className="nav-item-icon">
              <img src={`${BASE}/icons/home-05.svg`} alt="dashboard" />
            </div>
            <span className="nav-item-text">Dashboard</span>
          </NavLink>
          <NavLink to="/worklist" className={`nav-item ${isActive('/worklist') ? 'active' : ''}`}>
            <div className="nav-item-icon">
              <img src={`${BASE}/icons/clipboard-check.svg`} alt="worklist" />
            </div>
            <span className="nav-item-text">Worklist</span>
          </NavLink>
          <NavLink to="/marketplace" className={`nav-item ${isActive('/marketplace') ? 'active' : ''}`}>
            <div className="nav-item-icon">
              <img src={`${BASE}/icons/grid-01.svg`} alt="marketplace" />
            </div>
            <span className="nav-item-text">Marketplace</span>
          </NavLink>
          <NavLink to="/favorites" className={`nav-item ${isActive('/favorites') ? 'active' : ''}`}>
            <div className="nav-item-icon">
              <img src={`${BASE}/icons/layers-three-02.svg`} alt="favorites" />
            </div>
            <span className="nav-item-text">Favorites</span>
          </NavLink>
        </nav>
        <div className="sidebar-middle">
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span className="sidebar-section-title">Projects</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" className={`sidebar-section-arrow ${!projectsOpen ? 'collapsed' : ''}`} style={{ width: 16, height: 16 }} />
            </button>
            {projectsOpen && (
              <div className="sidebar-section-content">
                <button className="sidebar-item" onClick={() => navigate('/projects')}>
                  <div className="sidebar-item-inner">
                    <img src={`${BASE}/icons/folder-plus.svg`} alt="create" className="sidebar-item-icon" />
                    <span className="sidebar-item-text">Create Project</span>
                  </div>
                </button>
                {projects.map(p => (
                  <button key={p.id} className="sidebar-item" onClick={() => navigate(`/projects/${p.id}`)}>
                    <div className="sidebar-item-inner">
                      <img src={`${BASE}/icons/folder-check.svg`} alt="project" className="sidebar-item-icon" />
                      <span className="sidebar-item-text">{p.name.length > 22 ? p.name.slice(0, 22) + '...' : p.name}</span>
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
              <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" className={`sidebar-section-arrow ${!chatsOpen ? 'collapsed' : ''}`} style={{ width: 16, height: 16 }} />
            </button>
            {chatsOpen && (
              <div className="sidebar-section-content">
                <button className="sidebar-item" onClick={handleNewChat}>
                  <div className="sidebar-item-inner">
                    <img src={`${BASE}/icons/message-plus-circle.svg`} alt="new" className="sidebar-item-icon" />
                    <span className="sidebar-item-text">Start new chat</span>
                  </div>
                </button>
                {chats.map(c => (
                  <button key={c.id} className="sidebar-item" onClick={() => navigate(`/chat/${c.id}`)}>
                    <div className="sidebar-item-inner">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" className="sidebar-item-icon" />
                      <span className="sidebar-item-text">{c.title.length > 22 ? c.title.slice(0, 22) + '...' : c.title}</span>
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
              <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" className={`sidebar-section-arrow ${!archivesOpen ? 'collapsed' : ''}`} style={{ width: 16, height: 16, transform: archivesOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </button>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-user" onClick={() => navigate('/dashboard')} style={{ cursor: 'pointer' }}>
            <div className="sidebar-user-avatar">
              <div className="sidebar-user-avatar-img">
                {user?.avatar_url ? <img src={user.avatar_url} alt={user.name} /> : null}
              </div>
              <span className="sidebar-user-status" />
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">{user?.name || 'Matthew Hogger'}</span>
              <span className="sidebar-user-role">{user?.title || 'Solution Architect'}</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="main-inner">
          <Outlet />
        </div>
      </main>
    </div>
  );
}