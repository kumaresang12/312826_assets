import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BASE, get_chats, create_chat } from '../api-client';
import type { ChatResponse } from '../types';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [recentChats, setRecentChats] = useState<ChatResponse[]>([]);

  useEffect(() => {
    const loadChats = async () => {
      try {
        const data = await get_chats({ page_size: 3 });
        setRecentChats(data.items);
      } catch {
        setRecentChats([]);
      }
    };
    loadChats();
  }, []);

  const handleNewChat = async () => {
    try {
      const chat = await create_chat({});
      navigate(`/chats/${chat.id}`);
    } catch {
      navigate('/chats');
    }
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo">
          <img src={`${BASE}/icons/group-2061-3.svg`} alt="Logo" className="header-logo-ai-icon" />
          <span className="header-logo-text-new">
            <span className="header-logo-re">RE</span>
            <span className="header-logo-invention">INVENTION.AI</span>
          </span>
        </div>
        <div className="header-actions">
          <button className="header-action-btn header-action-circle">
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-action-btn header-action-circle">
            <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" style={{ width: 20, height: 20 }} />
          </button>
          <button className="header-action-btn header-action-circle">
            <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" style={{ width: 20, height: 20 }} />
            <span className="notification-badge-new" />
          </button>
        </div>
      </header>
      <aside className="sidebar sidebar-new">
        <div className="sidebar-top-new">
          <nav className="sidebar-nav-new">
            <button className={`sidebar-nav-item-new ${isActive('/dashboard') ? 'active' : ''}`} onClick={() => navigate('/dashboard')}>
              <div className={`sidebar-nav-icon-new ${isActive('/dashboard') ? 'active' : ''}`}>
                <img src={`${BASE}/icons/stars-01.svg`} alt="AI Starters" style={{ width: 22, height: 22 }} />
              </div>
              <span className="sidebar-nav-text-new">AI Starters</span>
            </button>
            <button className={`sidebar-nav-item-new`} onClick={() => navigate('/dashboard')}>
              <div className="sidebar-nav-icon-new">
                <img src={`${BASE}/icons/home-05.svg`} alt="Dashboard" style={{ width: 22, height: 22 }} />
              </div>
              <span className="sidebar-nav-text-new secondary">Dashboard</span>
            </button>
            <button className={`sidebar-nav-item-new ${isActive('/worklist') ? 'active' : ''}`} onClick={() => navigate('/worklist')}>
              <div className="sidebar-nav-icon-new">
                <img src={`${BASE}/icons/clipboard-check.svg`} alt="Worklist" style={{ width: 22, height: 22 }} />
              </div>
              <span className="sidebar-nav-text-new secondary">Worklist</span>
            </button>
            <button className={`sidebar-nav-item-new ${isActive('/marketplace') ? 'active' : ''}`} onClick={() => navigate('/marketplace')}>
              <div className="sidebar-nav-icon-new">
                <img src={`${BASE}/icons/grid-01.svg`} alt="Marketplace" style={{ width: 22, height: 22 }} />
              </div>
              <span className="sidebar-nav-text-new secondary">Marketplace</span>
            </button>
            <button className={`sidebar-nav-item-new ${isActive('/favorites') ? 'active' : ''}`} onClick={() => navigate('/favorites')}>
              <div className="sidebar-nav-icon-new">
                <img src={`${BASE}/icons/layers-three-02.svg`} alt="Favorites" style={{ width: 22, height: 22 }} />
              </div>
              <span className="sidebar-nav-text-new secondary">Favorites</span>
            </button>
          </nav>
        </div>
        <div className="sidebar-sections">
          <div className="sidebar-divider-new" />
          <div className="sidebar-section-new">
            <button className="sidebar-section-header-new" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span className="sidebar-section-title-new">Projects</span>
              <img
                src={`${BASE}/icons/chevron-down.svg`}
                alt="Toggle"
                className="sidebar-section-chevron-new"
                style={{ transform: projectsExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
              />
            </button>
            {projectsExpanded && (
              <div className="sidebar-section-list-new">
                <button className="sidebar-section-item-new" onClick={() => navigate('/projects')}>
                  <img src={`${BASE}/icons/folder-plus.svg`} alt="Create" style={{ width: 14, height: 14 }} />
                  <span>Create Project</span>
                </button>
                <button className="sidebar-section-item-new">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="Project" style={{ width: 14, height: 14 }} />
                  <span>Technology Reinvention ...</span>
                </button>
                <button className="sidebar-section-item-new">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="Project" style={{ width: 14, height: 14 }} />
                  <span>Technology Reinvention ...</span>
                </button>
                <button className="sidebar-section-item-new">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="Project" style={{ width: 14, height: 14 }} />
                  <span>Technology Reinvention ...</span>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-divider-new" />
          <div className="sidebar-section-new">
            <button className="sidebar-section-header-new" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span className="sidebar-section-title-new">Recent Chats</span>
              <img
                src={`${BASE}/icons/chevron-down.svg`}
                alt="Toggle"
                className="sidebar-section-chevron-new"
                style={{ transform: chatsExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
              />
            </button>
            {chatsExpanded && (
              <div className="sidebar-section-list-new">
                <button className="sidebar-section-item-new" onClick={handleNewChat}>
                  <img src={`${BASE}/icons/message-plus-circle.svg`} alt="New" style={{ width: 14, height: 14 }} />
                  <span>Start new chat</span>
                </button>
                {recentChats.length > 0 ? recentChats.map((chat) => (
                  <button key={chat.id} className="sidebar-section-item-new" onClick={() => navigate(`/chats/${chat.id}`)}>
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" style={{ width: 14, height: 14 }} />
                    <span>{chat.title || 'Technology Reinvention ...'}</span>
                  </button>
                )) : (
                  <>
                    <button className="sidebar-section-item-new">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" style={{ width: 14, height: 14 }} />
                      <span>Technology Reinvention ...</span>
                    </button>
                    <button className="sidebar-section-item-new">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" style={{ width: 14, height: 14 }} />
                      <span>Technology Reinvention ...</span>
                    </button>
                    <button className="sidebar-section-item-new">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" style={{ width: 14, height: 14 }} />
                      <span>Technology Reinvention ...</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          <div className="sidebar-divider-new" />
          <div className="sidebar-section-new">
            <button className="sidebar-section-header-new sidebar-archives">
              <span className="sidebar-section-title-new">Archives</span>
              <img
                src={`${BASE}/icons/chevron-down.svg`}
                alt="Toggle"
                className="sidebar-section-chevron-new"
                style={{ transform: 'rotate(-90deg)' }}
              />
            </button>
          </div>
        </div>
        <div className="sidebar-user-new">
          <div className="sidebar-user-avatar-new">
            <div className="sidebar-user-avatar-img" />
            <span className="sidebar-user-status-new" />
          </div>
          <div className="sidebar-user-info-new">
            <span className="sidebar-user-name-new">Matthew Hogger</span>
            <span className="sidebar-user-role-new">Solution Architect</span>
          </div>
        </div>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}