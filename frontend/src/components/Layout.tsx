import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BASE, get_current_user } from '../api-client';
import type { UserResponse } from '../types';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const userData = await get_current_user();
        setUser(userData);
      } catch {
        // silently fail
      }
    };
    loadUser();
  }, []);

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="app-layout">
      <header className="header">
        <div className="header-logo" onClick={() => navigate('/dashboard')}>
          <div className="header-logo-icon">
            <img src={`${BASE}/icons/vector-14.svg`} alt="Accenture" className="accenture-arrow" />
            <img src={`${BASE}/icons/vector-251.svg`} alt="" className="divider" />
          </div>
          <div className="header-logo-brand">
            <img src={`${BASE}/icons/group-2061.svg`} alt="" className="brand-icon" />
            <div className="brand-text">
              <img src={`${BASE}/icons/vector-13.svg`} alt="" style={{ height: '16px' }} />
              <img src={`${BASE}/icons/vector-12.svg`} alt="" style={{ height: '16px' }} />
              <img src={`${BASE}/icons/vector.svg`} alt="" style={{ height: '16px' }} />
              <img src={`${BASE}/icons/vector-10.svg`} alt="" style={{ height: '16px' }} />
              <img src={`${BASE}/icons/vector-9.svg`} alt="" style={{ height: '16px' }} />
              <img src={`${BASE}/icons/vector-8.svg`} alt="" style={{ height: '16px' }} />
              <img src={`${BASE}/icons/vector-7.svg`} alt="" style={{ height: '16px' }} />
              <img src={`${BASE}/icons/vector-6.svg`} alt="" style={{ height: '16px' }} />
              <img src={`${BASE}/icons/vector.svg`} alt="" style={{ height: '16px' }} />
              <img src={`${BASE}/icons/vector-4.svg`} alt="" style={{ height: '17px' }} />
              <img src={`${BASE}/icons/vector-3.svg`} alt="" style={{ height: '16px' }} />
              <img src={`${BASE}/icons/vector-2.svg`} alt="" style={{ height: '2px', marginTop: '14px' }} />
              <img src={`${BASE}/icons/vector-1.svg`} alt="" style={{ height: '16px' }} />
              <img src={`${BASE}/icons/vector.svg`} alt="" style={{ height: '16px' }} />
            </div>
          </div>
        </div>
        <div className="header-actions">
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-31.svg`} alt="Search" />
          </button>
          <button className="header-action-btn">
            <img src={`${BASE}/icons/svg-32.svg`} alt="Settings" />
          </button>
          <button className="header-action-btn notification">
            <img src={`${BASE}/icons/svg-33.svg`} alt="Notifications" />
            <span className="notification-badge" />
          </button>
        </div>
      </header>
      <aside className="sidebar">
        <div>
          <div className="sidebar-top">
            <button className="new-chat-btn">
              <div className="avatar-container">
                <img src={`${BASE}/icons/svg-49.svg`} alt="" style={{ width: '22px', height: '22px' }} />
              </div>
              <span>New Chat</span>
            </button>
          </div>
          <nav className="sidebar-nav">
            <button className={`nav-item ${isActive('/dashboard') ? 'active' : ''}`} onClick={() => navigate('/dashboard')}>
              <div className="icon-container">
                <img src={`${BASE}/icons/svg-34.svg`} alt="" />
              </div>
              <span>Dashboard</span>
            </button>
            <button className={`nav-item ${isActive('/worklist') ? 'active' : ''}`} onClick={() => navigate('/worklist')}>
              <div className="icon-container">
                <img src={`${BASE}/icons/svg-35.svg`} alt="" />
              </div>
              <span>Worklist</span>
            </button>
            <button className={`nav-item ${isActive('/marketplace') ? 'active' : ''}`} onClick={() => navigate('/marketplace')}>
              <div className="icon-container">
                <img src={`${BASE}/icons/svg-36.svg`} alt="" />
              </div>
              <span>Marketplace</span>
            </button>
            <button className={`nav-item ${isActive('/projects') ? 'active' : ''}`} onClick={() => navigate('/projects')}>
              <div className="icon-container">
                <img src={`${BASE}/icons/svg-37.svg`} alt="" />
              </div>
              <span>Projects</span>
            </button>
            <button className={`nav-item ${isActive('/favorites') ? 'active' : ''}`} onClick={() => navigate('/favorites')}>
              <div className="icon-container">
                <img src={`${BASE}/icons/svg-38.svg`} alt="" />
              </div>
              <span>Favorites</span>
            </button>
          </nav>
          <div className="sidebar-divider"><hr /></div>
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span>Projects</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="" style={{ transform: projectsOpen ? 'rotate(180deg)' : 'rotate(0)' }} />
            </button>
            {projectsOpen && (
              <div className="section-items">
                <button className="section-item" onClick={() => navigate('/projects')}>
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-40.svg`} alt="" />
                    <span>Create Project</span>
                  </div>
                </button>
                <button className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-41.svg`} alt="" />
                    <span>Technology Rein…</span>
                  </div>
                </button>
                <button className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-44.svg`} alt="" />
                    <span>Technology Reinve…</span>
                  </div>
                </button>
                <button className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-46.svg`} alt="" />
                    <span>Technology Reinve…</span>
                  </div>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-divider"><hr /></div>
          <div className="sidebar-section">
            <button className="section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span>Recent Chats</span>
              <img src={`${BASE}/icons/svg-39.svg`} alt="" style={{ transform: chatsOpen ? 'rotate(180deg)' : 'rotate(0)' }} />
            </button>
            {chatsOpen && (
              <div className="section-items">
                <button className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-49.svg`} alt="" />
                    <span>Start new chat</span>
                  </div>
                </button>
                <button className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-50.svg`} alt="" />
                    <span>Technology Reinve…</span>
                  </div>
                </button>
                <button className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-52.svg`} alt="" />
                    <span>Technology Reinve…</span>
                  </div>
                </button>
                <button className="section-item">
                  <div className="section-item-content">
                    <img src={`${BASE}/icons/svg-54.svg`} alt="" />
                    <span>Technology Reinve…</span>
                  </div>
                </button>
              </div>
            )}
          </div>
          <div className="sidebar-divider"><hr /></div>
          <div className="sidebar-section">
            <button className="section-header">
              <span>Archives</span>
              <img src={`${BASE}/icons/svg-56.svg`} alt="" />
            </button>
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar">
              <div style={{ width: '42px', height: '42px', borderRadius: '50%', background: 'var(--color-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: 500, color: 'var(--color-secondary)' }}>
                {user?.name?.charAt(0) || 'M'}
              </div>
              <span className="user-status" />
            </div>
            <div className="user-info">
              <span className="user-name">{user?.name || 'Matthew Hogger'}</span>
              <span className="user-role">{user?.role?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'Solution Architect'}</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="main-content">
        {children}
        <footer className="app-footer">
          <p>© 2026 Accenture. All rights reserved.</p>
        </footer>
      </main>
      <button className="fab-button">
        <div style={{ width: '28px', height: '28px', background: 'transparent' }} />
      </button>
    </div>
  );
}