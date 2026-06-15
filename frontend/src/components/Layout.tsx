import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BASE, get_sidebar_data, create_chat } from '../api-client';
import type { SidebarDataResponse } from '../types';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarData, setSidebarData] = useState<SidebarDataResponse | null>(null);
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivesOpen, setArchivesOpen] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_sidebar_data();
        setSidebarData(data);
      } catch (e) {
        console.error('Failed to load sidebar data', e);
      }
    };
    load();
  }, []);

  const handleNewChat = async () => {
    try {
      const chat = await create_chat({});
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      console.error('Failed to create chat', e);
    }
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/group-2061-3.svg`} alt="Logo" className="header-logo-icon" />
          <span className="header-logo-text">
            <span>RE</span><span>INVENTION.AI</span>
          </span>
        </div>
        <div className="header-actions">
          <button className="header-action-btn">
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" />
            <span className="header-notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div className="sidebar-content">
          <div className="sidebar-top">
            <nav className="sidebar-nav">
              <button className="sidebar-nav-item" onClick={() => navigate('/ai-starters')}>
                <div className={`sidebar-nav-icon${isActive('/ai-starters') ? ' active' : ''}`}>
                  <img src={`${BASE}/icons/stars-01.svg`} alt="AI Starters" style={{ filter: isActive('/ai-starters') ? 'brightness(0) invert(1)' : 'none', width: 22, height: 22 }} />
                </div>
                <span className={`sidebar-nav-text${isActive('/ai-starters') ? ' active' : ''}`}>AI Starters</span>
              </button>
              <button className="sidebar-nav-item" onClick={() => navigate('/dashboard')}>
                <div className={`sidebar-nav-icon${isActive('/dashboard') ? ' active' : ''}`}>
                  <img src={`${BASE}/icons/home-05.svg`} alt="Dashboard" style={{ filter: isActive('/dashboard') ? 'brightness(0) invert(1)' : 'none', width: 22, height: 22 }} />
                </div>
                <span className={`sidebar-nav-text${isActive('/dashboard') ? ' active' : ''}`}>Dashboard</span>
              </button>
              <button className="sidebar-nav-item" onClick={() => navigate('/worklist')}>
                <div className={`sidebar-nav-icon${isActive('/worklist') || isActive('/worklist/grouped') ? ' active' : ''}`}>
                  <img src={`${BASE}/icons/clipboard-check.svg`} alt="Worklist" style={{ filter: isActive('/worklist') || isActive('/worklist/grouped') ? 'brightness(0) invert(1)' : 'none', width: 22, height: 22 }} />
                </div>
                <span className={`sidebar-nav-text${isActive('/worklist') || isActive('/worklist/grouped') ? ' active' : ''}`}>Worklist</span>
              </button>
              <button className="sidebar-nav-item" onClick={() => navigate('/marketplace')}>
                <div className={`sidebar-nav-icon${isActive('/marketplace') ? ' active' : ''}`}>
                  <img src={`${BASE}/icons/grid-01.svg`} alt="Marketplace" style={{ filter: isActive('/marketplace') ? 'brightness(0) invert(1)' : 'none', width: 22, height: 22 }} />
                </div>
                <span className={`sidebar-nav-text${isActive('/marketplace') ? ' active' : ''}`}>Marketplace</span>
              </button>
              <button className="sidebar-nav-item" onClick={() => navigate('/favorites')}>
                <div className={`sidebar-nav-icon${isActive('/favorites') ? ' active' : ''}`}>
                  <img src={`${BASE}/icons/layers-three-02.svg`} alt="Favorites" style={{ filter: isActive('/favorites') ? 'brightness(0) invert(1)' : 'none', width: 22, height: 22 }} />
                </div>
                <span className={`sidebar-nav-text${isActive('/favorites') ? ' active' : ''}`}>Favorites</span>
              </button>
            </nav>
          </div>
          <div className="sidebar-sections">
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
                <span className="sidebar-section-title">Projects</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="" className={`sidebar-section-chevron${!projectsOpen ? ' collapsed' : ''}`} style={{ width: 16, height: 16 }} />
              </button>
              {projectsOpen && (
                <div className="sidebar-section-items">
                  <button className="sidebar-section-item" onClick={() => navigate('/projects')}>
                    <img src={`${BASE}/icons/folder-plus.svg`} alt="" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Create Project</span>
                  </button>
                  {(sidebarData?.recent_projects || []).slice(0, 3).map((project) => (
                    <button key={project.id} className="sidebar-section-item" onClick={() => navigate(`/projects/${project.id}`)}>
                      <img src={`${BASE}/icons/folder-check.svg`} alt="" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">{project.name.length > 22 ? project.name.slice(0, 22) + '...' : project.name}</span>
                    </button>
                  ))}
                  {(!sidebarData?.recent_projects || sidebarData.recent_projects.length === 0) && (
                    <>
                      <button className="sidebar-section-item">
                        <img src={`${BASE}/icons/folder-check.svg`} alt="" className="sidebar-section-item-icon" />
                        <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                      </button>
                      <button className="sidebar-section-item">
                        <img src={`${BASE}/icons/folder-check.svg`} alt="" className="sidebar-section-item-icon" />
                        <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                      </button>
                      <button className="sidebar-section-item">
                        <img src={`${BASE}/icons/folder-check.svg`} alt="" className="sidebar-section-item-icon" />
                        <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)}>
                <span className="sidebar-section-title">Recent Chats</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="" className={`sidebar-section-chevron${!chatsOpen ? ' collapsed' : ''}`} style={{ width: 16, height: 16, transform: chatsOpen ? 'rotate(180deg)' : 'rotate(0deg)' }} />
              </button>
              {chatsOpen && (
                <div className="sidebar-section-items">
                  <button className="sidebar-section-item" onClick={handleNewChat}>
                    <img src={`${BASE}/icons/message-plus-circle.svg`} alt="" className="sidebar-section-item-icon" />
                    <span className="sidebar-section-item-text">Start new chat</span>
                  </button>
                  {(sidebarData?.recent_chats || []).slice(0, 3).map((chat) => (
                    <button key={chat.id} className="sidebar-section-item" onClick={() => navigate(`/chats/${chat.id}`)}>
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="" className="sidebar-section-item-icon" />
                      <span className="sidebar-section-item-text">{chat.title.length > 22 ? chat.title.slice(0, 22) + '...' : chat.title}</span>
                    </button>
                  ))}
                  {(!sidebarData?.recent_chats || sidebarData.recent_chats.length === 0) && (
                    <>
                      <button className="sidebar-section-item">
                        <img src={`${BASE}/icons/message-circle-01.svg`} alt="" className="sidebar-section-item-icon" />
                        <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                      </button>
                      <button className="sidebar-section-item">
                        <img src={`${BASE}/icons/message-circle-01.svg`} alt="" className="sidebar-section-item-icon" />
                        <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                      </button>
                      <button className="sidebar-section-item">
                        <img src={`${BASE}/icons/message-circle-01.svg`} alt="" className="sidebar-section-item-icon" />
                        <span className="sidebar-section-item-text">Technology Reinvention ...</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
            <div className="sidebar-divider" />
            <div className="sidebar-section">
              <button className="sidebar-section-header" onClick={() => setArchivesOpen(!archivesOpen)}>
                <span className="sidebar-section-title">Archives</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="" className={`sidebar-section-chevron${!archivesOpen ? ' collapsed' : ''}`} style={{ width: 16, height: 16, transform: archivesOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
              </button>
            </div>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-content">
            <div className="sidebar-user-avatar">
              <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'linear-gradient(180deg, #B7A8F9 0%, #FFD2D4 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 500, color: '#1D163D' }}>
                {sidebarData?.user?.name?.charAt(0) || 'M'}
              </div>
              <span className="sidebar-user-status" />
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">{sidebarData?.user?.name || 'Matthew Hogger'}</span>
              <span className="sidebar-user-role">{sidebarData?.user?.role || 'Solution Architect'}</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <div className="main-inner">
          {children}
        </div>
        <footer className="footer">
          <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}