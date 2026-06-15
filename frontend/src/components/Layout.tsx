import { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { BASE, get_chats, get_projects, create_chat } from '../api-client';
import type { Chat, Project } from '../types';
export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivesOpen, setArchivesOpen] = useState(false);
  const [recentProjects, setRecentProjects] = useState<Project[]>([]);
  const [recentChats, setRecentChats] = useState<Chat[]>([]);
  useEffect(() => {
    const loadData = async () => {
      try {
        const [projectsRes, chatsRes] = await Promise.all([
          get_projects({ page_size: 3 }),
          get_chats({ page_size: 3, is_archived: false }),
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
      const chat = await create_chat({ title: 'New Chat' });
      navigate(`/chat/${chat.id}`);
    } catch (e) {
      console.error(e);
    }
  };
  return (
    <div className="app-container">
      <header className="header">
        <div className="header-logo">
          <div className="header-logo-mark">
            <img src={`${BASE}/icons/group-2061-3.svg`} alt="logo" style={{ width: 24, height: 24 }} />
            <span style={{ fontFamily: "'Inclusive Sans', sans-serif", fontSize: 17, fontWeight: 400, letterSpacing: '-0.51px', color: '#1D163D', marginLeft: 14 }}>
              <span style={{ fontWeight: 500 }}>RE</span>
              <span style={{ fontWeight: 300 }}>INVENTION.AI</span>
            </span>
          </div>
        </div>
        <div className="header-actions">
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-action-btn" onClick={() => {}}>
            <img src={`${BASE}/icons/moon-01.svg`} alt="theme" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-action-btn" onClick={() => navigate('/notifications')}>
            <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" style={{ width: 20, height: 20 }} />
            <img src={`${BASE}/icons/ellipse-1154.svg`} alt="" style={{ position: 'absolute', top: -3, right: -3, width: 7, height: 7 }} />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <NavLink to="/chat" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} style={{ marginBottom: 8 }}>
            <div className="nav-icon-wrapper" style={{ background: 'linear-gradient(70deg, #46AFB8, #D9A439)', borderRadius: 18, width: 35, height: 35, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <img src={`${BASE}/icons/stars-01.svg`} alt="AI" style={{ width: 22, height: 22, filter: 'brightness(0) invert(1)' }} />
            </div>
            <span className="nav-text" style={{ fontWeight: 500, color: '#1D163D' }}>AI Starters</span>
          </NavLink>
        </div>
        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <div className="nav-icon-wrapper">
              <img src={`${BASE}/icons/home-05.svg`} alt="dashboard" style={{ width: 22, height: 22 }} />
            </div>
            <span className="nav-text">Dashboard</span>
          </NavLink>
          <NavLink to="/worklist" className={({ isActive }) => `nav-item ${isActive || location.pathname.startsWith('/worklist') ? 'active' : ''}`}>
            <div className="nav-icon-wrapper">
              <img src={`${BASE}/icons/clipboard-check.svg`} alt="worklist" style={{ width: 22, height: 22 }} />
            </div>
            <span className="nav-text">Worklist</span>
          </NavLink>
          <NavLink to="/marketplace" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <div className="nav-icon-wrapper">
              <img src={`${BASE}/icons/grid-01.svg`} alt="marketplace" style={{ width: 22, height: 22 }} />
            </div>
            <span className="nav-text">Marketplace</span>
          </NavLink>
          <NavLink to="/favorites" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <div className="nav-icon-wrapper">
              <img src={`${BASE}/icons/layers-three-02.svg`} alt="favorites" style={{ width: 22, height: 22 }} />
            </div>
            <span className="nav-text">Favorites</span>
          </NavLink>
        </nav>
        <div className="sidebar-sections">
          <div className="sidebar-section-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span className="section-title">Projects</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" className={`section-chevron ${!projectsOpen ? 'collapsed' : ''}`} style={{ width: 16, height: 16, transform: projectsOpen ? 'rotate(180deg)' : 'rotate(0deg)' }} />
            </button>
            {projectsOpen && (
              <div className="section-items">
                <button className="section-item" onClick={() => navigate('/projects')}>
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/folder-plus.svg`} alt="add" className="section-item-icon" style={{ width: 14, height: 14 }} />
                    <span className="section-item-text" style={{ fontSize: 12 }}>Create Project</span>
                  </div>
                </button>
                {recentProjects.map(p => (
                  <button key={p.id} className="section-item" onClick={() => navigate(`/projects/${p.id}`)}>
                    <div className="section-item-content">
                      <img src={`${BASE}/icons/folder-check.svg`} alt="project" className="section-item-icon" style={{ width: 14, height: 14 }} />
                      <span className="section-item-text" style={{ fontSize: 12 }}>{p.name.length > 22 ? p.name.slice(0, 22) + '...' : p.name}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-section-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span className="section-title">Recent Chats</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" className={`section-chevron ${!chatsOpen ? 'collapsed' : ''}`} style={{ width: 16, height: 16, transform: chatsOpen ? 'rotate(180deg)' : 'rotate(0deg)' }} />
            </button>
            {chatsOpen && (
              <div className="section-items">
                <button className="section-item" onClick={handleNewChat}>
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/message-plus-circle.svg`} alt="add" className="section-item-icon" style={{ width: 14, height: 14 }} />
                    <span className="section-item-text" style={{ fontSize: 12 }}>Start new chat</span>
                  </div>
                </button>
                {recentChats.map(c => (
                  <button key={c.id} className="section-item" onClick={() => navigate(`/chat/${c.id}`)}>
                    <div className="section-item-content">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" className="section-item-icon" style={{ width: 14, height: 14 }} />
                      <span className="section-item-text" style={{ fontSize: 12 }}>{c.title.length > 22 ? c.title.slice(0, 22) + '...' : c.title}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-section-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setArchivesOpen(!archivesOpen)}>
              <span className="section-title">Archives</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="toggle" className="section-chevron" style={{ width: 16, height: 16, transform: archivesOpen ? 'rotate(180deg)' : 'rotate(-90deg)' }} />
            </button>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile" onClick={() => {}} style={{ cursor: 'pointer' }}>
            <div className="user-avatar-wrapper">
              <div className="user-avatar" style={{ background: 'linear-gradient(180deg, #B7A8F9 0%, #FFD2D4 100%)' }}>
                <div style={{ width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 14, fontWeight: 500 }}>MH</div>
              </div>
              <span className="user-status" style={{ width: 6, height: 6, background: '#46AFB8', right: 1, bottom: 1 }} />
            </div>
            <div className="user-info">
              <span className="user-name" style={{ fontSize: 14, fontFamily: 'Graphik, sans-serif', letterSpacing: '-0.42px' }}>Matthew Hogger</span>
              <span className="user-role" style={{ fontSize: 12, fontFamily: 'Graphik, sans-serif', letterSpacing: '-0.36px' }}>Solution Architect</span>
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