import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { BASE, get_projects, get_chats, create_chat } from '../api-client';
import type { Project, Chat } from '../types';
export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivesOpen, setArchivesOpen] = useState(false);
  useEffect(() => {
    get_projects({ page_size: 3 }).then(r => setProjects(r.items)).catch(() => {});
    get_chats({ page_size: 3 }).then(r => setChats(r.items)).catch(() => {});
  }, []);
  const handleNewChat = async () => {
    try {
      const chat = await create_chat({ title: 'New Chat' });
      navigate(`/chat/${chat.id}`);
    } catch (e) { console.error(e); }
  };
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <div className="logo-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="11" stroke="url(#logoGrad1)" strokeWidth="3"/>
              <circle cx="12" cy="12" r="5" fill="white" stroke="url(#logoGrad2)" strokeWidth="4"/>
              <defs>
                <linearGradient id="logoGrad1" x1="0" y1="0" x2="24" y2="24">
                  <stop stopColor="#46AFB8"/>
                  <stop offset="1" stopColor="#D9A439"/>
                </linearGradient>
                <linearGradient id="logoGrad2" x1="7" y1="7" x2="17" y2="17">
                  <stop stopColor="#46AFB8"/>
                  <stop offset="1" stopColor="#D9A439"/>
                </linearGradient>
              </defs>
            </svg>
            <span style={{ marginLeft: '14px', fontSize: '17px', fontWeight: 400, letterSpacing: '-0.51px', color: '#1D163D' }}>
              <span style={{ fontWeight: 500 }}>RE</span>
              <span style={{ fontWeight: 300 }}>INVENTION.AI</span>
            </span>
          </div>
        </div>
        <div className="header-actions">
          <button className="header-btn">
            <img src={`${BASE}/icons/search-lg.svg`} alt="search" style={{ width: '20px', height: '20px' }} />
          </button>
          <button className="header-btn">
            <img src={`${BASE}/icons/moon-01.svg`} alt="theme" style={{ width: '20px', height: '20px' }} />
          </button>
          <button className="header-btn" style={{ position: 'relative' }}>
            <img src={`${BASE}/icons/bell-01.svg`} alt="notifications" style={{ width: '20px', height: '20px' }} />
            <span className="notification-badge"></span>
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-top">
          <button className="nav-button" onClick={() => navigate('/dashboard')}>
            <div className={`nav-icon-wrapper ${isActive('/dashboard') ? 'active' : ''}`}>
              <img src={`${BASE}/icons/stars-01.svg`} alt="AI" style={{ width: '22px', height: '22px', filter: isActive('/dashboard') ? 'brightness(0) invert(1)' : 'none' }} />
            </div>
            <span className={`nav-label ${isActive('/dashboard') ? 'active' : ''}`}>AI Starters</span>
          </button>
        </div>
        <nav className="sidebar-nav">
          <button className="nav-button" onClick={() => navigate('/dashboard')}>
            <div className="nav-icon-wrapper">
              <img src={`${BASE}/icons/home-05.svg`} alt="dashboard" style={{ width: '22px', height: '22px' }} />
            </div>
            <span className="nav-label">Dashboard</span>
          </button>
          <button className="nav-button" onClick={() => navigate('/worklist')}>
            <div className="nav-icon-wrapper">
              <img src={`${BASE}/icons/clipboard-check.svg`} alt="worklist" style={{ width: '22px', height: '22px' }} />
            </div>
            <span className={`nav-label ${isActive('/worklist') ? 'active' : ''}`}>Worklist</span>
          </button>
          <button className="nav-button" onClick={() => navigate('/marketplace')}>
            <div className="nav-icon-wrapper">
              <img src={`${BASE}/icons/grid-01.svg`} alt="marketplace" style={{ width: '22px', height: '22px' }} />
            </div>
            <span className="nav-label">Marketplace</span>
          </button>
          <button className="nav-button" onClick={() => navigate('/favorites')}>
            <div className="nav-icon-wrapper">
              <img src={`${BASE}/icons/layers-three-02.svg`} alt="favorites" style={{ width: '22px', height: '22px' }} />
            </div>
            <span className="nav-label">Favorites</span>
          </button>
        </nav>
        <div className="sidebar-sections">
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span>Projects</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: '16px', height: '16px', transform: projectsOpen ? 'rotate(180deg)' : 'none' }} />
            </button>
            {projectsOpen && (
              <div className="section-content">
                <button className="section-item" onClick={() => navigate('/projects')}>
                  <img src={`${BASE}/icons/folder-plus.svg`} alt="" style={{ width: '14px', height: '14px' }} />
                  <span className="section-item-text">Create Project</span>
                </button>
                {projects.map(p => (
                  <button key={p.id} className="section-item" onClick={() => navigate(`/projects/${p.id}`)}>
                    <img src={`${BASE}/icons/folder-check.svg`} alt="" style={{ width: '14px', height: '14px' }} />
                    <span className="section-item-text">{p.name.length > 22 ? p.name.slice(0, 22) + ' ...' : p.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span>Recent Chats</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: '16px', height: '16px', transform: chatsOpen ? 'rotate(0deg)' : 'rotate(-180deg)' }} />
            </button>
            {chatsOpen && (
              <div className="section-content">
                <button className="section-item" onClick={handleNewChat}>
                  <img src={`${BASE}/icons/message-plus-circle.svg`} alt="" style={{ width: '14px', height: '14px' }} />
                  <span className="section-item-text">Start new chat</span>
                </button>
                {chats.map(c => (
                  <button key={c.id} className="section-item" onClick={() => navigate(`/chat/${c.id}`)}>
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="" style={{ width: '14px', height: '14px' }} />
                    <span className="section-item-text">{c.title.length > 22 ? c.title.slice(0, 22) + ' ...' : c.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="sidebar-divider"></div>
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setArchivesOpen(!archivesOpen)}>
              <span>Archives</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: '16px', height: '16px', transform: archivesOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
            </button>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="user-avatar-wrapper">
            <div className="user-avatar"></div>
            <div className="user-status"></div>
          </div>
          <div className="user-info">
            <div className="user-name">Matthew Hogger</div>
            <div className="user-role">Solution Architect</div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="page-container">
          <Outlet />
        </div>
      </main>
    </div>
  );
}