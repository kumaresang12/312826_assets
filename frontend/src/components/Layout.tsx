import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { BASE, get_projects, get_chats, create_chat } from '../api-client';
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
    get_projects({ page_size: 3 }).then(r => setRecentProjects(r.items)).catch(() => {});
    get_chats({ page_size: 3 }).then(r => setRecentChats(r.items)).catch(() => {});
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
              <circle cx="12" cy="12" r="5" stroke="url(#logoGrad2)" strokeWidth="4"/>
              <defs>
                <linearGradient id="logoGrad1" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#46AFB8"/><stop offset="1" stopColor="#D9A439"/>
                </linearGradient>
                <linearGradient id="logoGrad2" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#46AFB8"/><stop offset="1" stopColor="#D9A439"/>
                </linearGradient>
              </defs>
            </svg>
          </div>
          <div className="logo-text">
            <span style={{ fontFamily: 'Inclusive Sans, Inter, sans-serif', fontSize: 17, fontWeight: 400, color: '#1D163D', letterSpacing: -0.51 }}>
              <span style={{ fontWeight: 500 }}>RE</span><span style={{ fontWeight: 300 }}>INVENTION.AI</span>
            </span>
          </div>
        </div>
        <div className="header-actions">
          <button className="header-btn" aria-label="Search">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <circle cx="9" cy="9" r="6" stroke="#808283" strokeWidth="1"/>
              <path d="M14 14L18 18" stroke="#808283" strokeWidth="1" strokeLinecap="round"/>
            </svg>
          </button>
          <button className="header-btn" aria-label="Theme">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M17 10.5C17 14.366 13.866 17.5 10 17.5C6.13401 17.5 3 14.366 3 10.5C3 6.63401 6.13401 3.5 10 3.5C10.3406 3.5 10.6759 3.52355 11.0039 3.56934C9.2039 4.67934 8 6.69934 8 9C8 12.3137 10.6863 15 14 15C14.6223 15 15.2187 14.8958 15.7742 14.7027C15.0672 16.3777 13.6714 17.5 12 17.5" stroke="#808283" strokeWidth="1"/>
            </svg>
          </button>
          <button className="header-btn" aria-label="Notifications" style={{ position: 'relative' }}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M4 8C4 4.68629 6.68629 2 10 2C13.3137 2 16 4.68629 16 8V12L18 14H2L4 12V8Z" stroke="#808283" strokeWidth="1"/>
              <path d="M8 17H12" stroke="#808283" strokeWidth="1" strokeLinecap="round"/>
            </svg>
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <nav className="sidebar-nav">
              <NavLink to="/dashboard" className={({ isActive: a }) => `nav-item ${a ? 'active' : ''}`} style={{ marginBottom: 0 }}>
                <span className={`nav-icon ${isActive('/dashboard') && location.pathname === '/dashboard' ? 'active' : ''}`} style={{ background: isActive('/dashboard') && location.pathname === '/dashboard' ? 'linear-gradient(70deg, #46AFB8 0%, #D9A439 100%)' : 'transparent' }}>
                  <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                    <path d="M11 2L2 8V20H8V14H14V20H20V8L11 2Z" stroke={isActive('/dashboard') && location.pathname === '/dashboard' ? '#FCFDFD' : '#74777A'} strokeWidth="1"/>
                  </svg>
                </span>
                <span>AI Starters</span>
              </NavLink>
              <NavLink to="/dashboard" className={({ isActive: a }) => `nav-item`}>
                <span className="nav-icon">
                  <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                    <path d="M3 9L11 3L19 9V19C19 19.5523 18.5523 20 18 20H4C3.44772 20 3 19.5523 3 19V9Z" stroke="#74777A" strokeWidth="1"/>
                    <path d="M9 20V14H13V20" stroke="#74777A" strokeWidth="1"/>
                  </svg>
                </span>
                <span>Dashboard</span>
              </NavLink>
              <NavLink to="/worklist" className={({ isActive: a }) => `nav-item ${a ? 'active' : ''}`}>
                <span className={`nav-icon ${isActive('/worklist') ? 'active' : ''}`}>
                  <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                    <rect x="3" y="3" width="16" height="16" rx="2" stroke={isActive('/worklist') ? '#FCFDFD' : '#74777A'} strokeWidth="1"/>
                    <path d="M7 8H15" stroke={isActive('/worklist') ? '#FCFDFD' : '#74777A'} strokeWidth="1"/>
                    <path d="M7 11H15" stroke={isActive('/worklist') ? '#FCFDFD' : '#74777A'} strokeWidth="1"/>
                    <path d="M7 14H11" stroke={isActive('/worklist') ? '#FCFDFD' : '#74777A'} strokeWidth="1"/>
                    <path d="M14 13L15 14L17 12" stroke={isActive('/worklist') ? '#FCFDFD' : '#74777A'} strokeWidth="1"/>
                  </svg>
                </span>
                <span>Worklist</span>
              </NavLink>
              <NavLink to="/marketplace" className={({ isActive: a }) => `nav-item ${a ? 'active' : ''}`}>
                <span className={`nav-icon ${isActive('/marketplace') ? 'active' : ''}`}>
                  <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                    <rect x="3" y="3" width="6" height="6" rx="1" stroke={isActive('/marketplace') ? '#FCFDFD' : '#74777A'} strokeWidth="1"/>
                    <rect x="13" y="3" width="6" height="6" rx="1" stroke={isActive('/marketplace') ? '#FCFDFD' : '#74777A'} strokeWidth="1"/>
                    <rect x="3" y="13" width="6" height="6" rx="1" stroke={isActive('/marketplace') ? '#FCFDFD' : '#74777A'} strokeWidth="1"/>
                    <rect x="13" y="13" width="6" height="6" rx="1" stroke={isActive('/marketplace') ? '#FCFDFD' : '#74777A'} strokeWidth="1"/>
                  </svg>
                </span>
                <span>Marketplace</span>
              </NavLink>
              <NavLink to="/favorites" className={({ isActive: a }) => `nav-item ${a ? 'active' : ''}`}>
                <span className={`nav-icon ${isActive('/favorites') ? 'active' : ''}`}>
                  <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                    <path d="M2 7L11 2L20 7V15L11 20L2 15V7Z" stroke={isActive('/favorites') ? '#FCFDFD' : '#74777A'} strokeWidth="1"/>
                    <path d="M2 7L11 12M11 12L20 7M11 12V20" stroke={isActive('/favorites') ? '#FCFDFD' : '#74777A'} strokeWidth="1"/>
                  </svg>
                </span>
                <span>Favorites</span>
              </NavLink>
            </nav>
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span>Projects</span>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ transform: projectsOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>
                <path d="M4 6L8 10L12 6" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            {projectsOpen && (
              <div className="section-list">
                <button className="section-item" onClick={() => navigate('/projects')}>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M1 4C1 2.89543 1.89543 2 3 2H5L6.5 3.5H11C12.1046 3.5 13 4.39543 13 5.5V10C13 11.1046 12.1046 12 11 12H3C1.89543 12 1 11.1046 1 10V4Z" stroke="#74777A" strokeWidth="1"/>
                    <path d="M7 6V10M5 8H9" stroke="#74777A" strokeWidth="1"/>
                  </svg>
                  <span>Create Project</span>
                </button>
                {recentProjects.map(p => (
                  <button key={p.id} className="section-item" onClick={() => navigate(`/projects/${p.id}`)}>
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M1 4C1 2.89543 1.89543 2 3 2H5L6.5 3.5H11C12.1046 3.5 13 4.39543 13 5.5V10C13 11.1046 12.1046 12 11 12H3C1.89543 12 1 11.1046 1 10V4Z" stroke="#74777A" strokeWidth="1"/>
                      <path d="M5 8L6 9L9 6" stroke="#74777A" strokeWidth="1"/>
                    </svg>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name.length > 22 ? p.name.slice(0, 22) + '...' : p.name}</span>
                  </button>
                ))}
                {recentProjects.length === 0 && (
                  <>
                    <button className="section-item">
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M1 4C1 2.89543 1.89543 2 3 2H5L6.5 3.5H11C12.1046 3.5 13 4.39543 13 5.5V10C13 11.1046 12.1046 12 11 12H3C1.89543 12 1 11.1046 1 10V4Z" stroke="#74777A" strokeWidth="1"/>
                        <path d="M5 8L6 9L9 6" stroke="#74777A" strokeWidth="1"/>
                      </svg>
                      <span>Technology Reinvention ...</span>
                    </button>
                    <button className="section-item">
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M1 4C1 2.89543 1.89543 2 3 2H5L6.5 3.5H11C12.1046 3.5 13 4.39543 13 5.5V10C13 11.1046 12.1046 12 11 12H3C1.89543 12 1 11.1046 1 10V4Z" stroke="#74777A" strokeWidth="1"/>
                        <path d="M5 8L6 9L9 6" stroke="#74777A" strokeWidth="1"/>
                      </svg>
                      <span>Technology Reinvention ...</span>
                    </button>
                    <button className="section-item">
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M1 4C1 2.89543 1.89543 2 3 2H5L6.5 3.5H11C12.1046 3.5 13 4.39543 13 5.5V10C13 11.1046 12.1046 12 11 12H3C1.89543 12 1 11.1046 1 10V4Z" stroke="#74777A" strokeWidth="1"/>
                        <path d="M5 8L6 9L9 6" stroke="#74777A" strokeWidth="1"/>
                      </svg>
                      <span>Technology Reinvention ...</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span>Recent Chats</span>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ transform: chatsOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>
                <path d="M4 6L8 10L12 6" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            {chatsOpen && (
              <div className="section-list">
                <button className="section-item" onClick={handleNewChat}>
                  <img src={`${BASE}/icons/message-plus-circle.svg`} alt="message-plus-circle" style={{ width: 14, height: 14 }} />
                  <span>Start new chat</span>
                </button>
                {recentChats.map(c => (
                  <button key={c.id} className="section-item" onClick={() => navigate(`/chat/${c.id}`)}>
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="message-circle-01" style={{ width: 14, height: 14 }} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.title.length > 22 ? c.title.slice(0, 22) + '...' : c.title}</span>
                  </button>
                ))}
                {recentChats.length === 0 && (
                  <>
                    <button className="section-item">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="message-circle-01" style={{ width: 14, height: 14 }} />
                      <span>Technology Reinvention ...</span>
                    </button>
                    <button className="section-item">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="message-circle-01" style={{ width: 14, height: 14 }} />
                      <span>Technology Reinvention ...</span>
                    </button>
                    <button className="section-item">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="message-circle-01" style={{ width: 14, height: 14 }} />
                      <span>Technology Reinvention ...</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setArchivesOpen(!archivesOpen)}>
              <span>Archives</span>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ transform: archivesOpen ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.2s' }}>
                <path d="M6 4L10 8L6 12" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="user-avatar">
            <img src={`${BASE}/avatar.jpg`} alt="User" onError={(e) => { (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=Matthew+Hogger&background=B7A8F9&color=1D163D`; }} />
            <span className="user-status" />
          </div>
          <div className="user-info">
            <div className="user-name">Matthew Hogger</div>
            <div className="user-role">Solution Architect</div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <Outlet />
        <footer className="page-footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}