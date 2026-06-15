import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_recent_chats } from '../api-client';
import type { Chat } from '../types';

export default function HomePage() {
  const navigate = useNavigate();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [recentChats, setRecentChats] = useState<Chat[]>([]);
  const [agentValue, setAgentValue] = useState('Agent');
  const [autoValue, setAutoValue] = useState('Auto');
  const [chatInput, setChatInput] = useState('');
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const loadChats = async () => {
      try {
        const data = await get_recent_chats(5);
        setRecentChats(data.chats);
      } catch {
        setRecentChats([]);
      }
    };
    loadChats();
  }, []);

  return (
    <div className="home-page">
      <div className="home-bg-effects">
        <div className="home-ellipse home-ellipse-1" />
        <div className="home-ellipse home-ellipse-2" />
        <div className="home-ellipse home-ellipse-3" />
        <div className="home-ellipse home-ellipse-4" />
        <div className="home-ellipse home-ellipse-5" />
        <div className="home-vector home-vector-1" />
        <div className="home-vector home-vector-2" />
        <div className="home-vector home-vector-3" />
        <div className="home-vector home-vector-4" />
      </div>
      <header className="home-header">
        <div className="home-header-logo">
          <img src={`${BASE}/icons/group-2061-3.svg`} alt="Logo" style={{ width: 24, height: 24 }} />
          <span className="home-header-logo-text">
            <span className="home-header-logo-re">RE</span>
            <span className="home-header-logo-invention">INVENTION.AI</span>
          </span>
        </div>
        <div className="home-header-actions">
          <button className="home-header-action-btn">
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" style={{ width: 20, height: 20 }} />
          </button>
          <button className="home-header-action-btn">
            <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" style={{ width: 20, height: 20 }} />
          </button>
          <button className="home-header-action-btn home-header-bell">
            <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" style={{ width: 20, height: 20 }} />
            <span className="home-notification-dot" />
          </button>
        </div>
      </header>
      <aside className="home-sidebar">
        <div className="home-sidebar-top">
          <div className="home-sidebar-nav">
            <button className="home-sidebar-nav-item active" onClick={() => navigate('/')}>
              <div className="home-sidebar-nav-icon active">
                <img src={`${BASE}/icons/stars-01.svg`} alt="AI Starters" style={{ width: 22, height: 22 }} />
              </div>
              <span className="home-sidebar-nav-text active">AI Starters</span>
            </button>
            <button className="home-sidebar-nav-item" onClick={() => navigate('/dashboard')}>
              <div className="home-sidebar-nav-icon">
                <img src={`${BASE}/icons/home-05.svg`} alt="Dashboard" style={{ width: 22, height: 22 }} />
              </div>
              <span className="home-sidebar-nav-text">Dashboard</span>
            </button>
            <button className="home-sidebar-nav-item" onClick={() => navigate('/worklist')}>
              <div className="home-sidebar-nav-icon">
                <img src={`${BASE}/icons/clipboard-check.svg`} alt="Worklist" style={{ width: 22, height: 22 }} />
              </div>
              <span className="home-sidebar-nav-text">Worklist</span>
            </button>
            <button className="home-sidebar-nav-item" onClick={() => navigate('/marketplace')}>
              <div className="home-sidebar-nav-icon">
                <img src={`${BASE}/icons/grid-01.svg`} alt="Marketplace" style={{ width: 22, height: 22 }} />
              </div>
              <span className="home-sidebar-nav-text">Marketplace</span>
            </button>
            <button className="home-sidebar-nav-item" onClick={() => navigate('/favorites')}>
              <div className="home-sidebar-nav-icon">
                <img src={`${BASE}/icons/layers-three-02.svg`} alt="Favorites" style={{ width: 22, height: 22 }} />
              </div>
              <span className="home-sidebar-nav-text">Favorites</span>
            </button>
          </div>
        </div>
        <div className="home-sidebar-content">
          <div className="home-sidebar-divider" />
          <div className="home-sidebar-section">
            <button className="home-sidebar-section-header" onClick={() => setProjectsOpen(!projectsOpen)}>
              <span className="home-sidebar-section-title">Projects</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="" className="home-sidebar-section-chevron" style={{ transform: projectsOpen ? 'rotate(180deg)' : 'rotate(0deg)', width: 16, height: 16 }} />
            </button>
            {projectsOpen && (
              <div className="home-sidebar-section-list">
                <button className="home-sidebar-section-item" onClick={() => navigate('/projects')}>
                  <img src={`${BASE}/icons/folder-plus.svg`} alt="" style={{ width: 14, height: 14 }} />
                  <span className="home-sidebar-section-item-text">Create Project</span>
                </button>
                <button className="home-sidebar-section-item">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="" style={{ width: 14, height: 14 }} />
                  <span className="home-sidebar-section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="home-sidebar-section-item">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="" style={{ width: 14, height: 14 }} />
                  <span className="home-sidebar-section-item-text">Technology Reinvention ...</span>
                </button>
                <button className="home-sidebar-section-item">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="" style={{ width: 14, height: 14 }} />
                  <span className="home-sidebar-section-item-text">Technology Reinvention ...</span>
                </button>
              </div>
            )}
          </div>
          <div className="home-sidebar-divider" />
          <div className="home-sidebar-section">
            <button className="home-sidebar-section-header" onClick={() => setChatsOpen(!chatsOpen)}>
              <span className="home-sidebar-section-title">Recent Chats</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="" className="home-sidebar-section-chevron" style={{ transform: chatsOpen ? 'rotate(0deg)' : 'rotate(180deg)', width: 16, height: 16 }} />
            </button>
            {chatsOpen && (
              <div className="home-sidebar-section-list">
                <button className="home-sidebar-section-item" onClick={() => navigate('/chats')}>
                  <img src={`${BASE}/icons/message-plus-circle.svg`} alt="" style={{ width: 14, height: 14 }} />
                  <span className="home-sidebar-section-item-text">Start new chat</span>
                </button>
                {recentChats.length > 0 ? recentChats.slice(0, 3).map(chat => (
                  <button key={chat.id} className="home-sidebar-section-item" onClick={() => navigate(`/chats/${chat.id}`)}>
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="" style={{ width: 14, height: 14 }} />
                    <span className="home-sidebar-section-item-text">{chat.title.length > 22 ? chat.title.slice(0, 22) + '...' : chat.title}</span>
                  </button>
                )) : (
                  <>
                    <button className="home-sidebar-section-item">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="" style={{ width: 14, height: 14 }} />
                      <span className="home-sidebar-section-item-text">Technology Reinvention ...</span>
                    </button>
                    <button className="home-sidebar-section-item">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="" style={{ width: 14, height: 14 }} />
                      <span className="home-sidebar-section-item-text">Technology Reinvention ...</span>
                    </button>
                    <button className="home-sidebar-section-item">
                      <img src={`${BASE}/icons/message-circle-01.svg`} alt="" style={{ width: 14, height: 14 }} />
                      <span className="home-sidebar-section-item-text">Technology Reinvention ...</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          <div className="home-sidebar-divider" />
          <div className="home-sidebar-section">
            <button className="home-sidebar-section-header" onClick={() => navigate('/chats?is_archived=true')}>
              <span className="home-sidebar-section-title">Archives</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="" className="home-sidebar-section-chevron" style={{ transform: 'rotate(-90deg)', width: 16, height: 16 }} />
            </button>
          </div>
        </div>
        <div className="home-sidebar-user">
          <div className="home-sidebar-user-avatar">
            <div className="home-sidebar-user-avatar-img" />
            <span className="home-sidebar-user-status" />
          </div>
          <div className="home-sidebar-user-info">
            <span className="home-sidebar-user-name">Matthew Hogger</span>
            <span className="home-sidebar-user-role">Solution Architect</span>
          </div>
        </div>
      </aside>
      <main className="home-main">
        <div className="home-hero">
          <div className="home-hero-orb">
            <div className="home-hero-orb-inner" />
            <div className="home-hero-orb-ring" />
            <div className="home-hero-orb-bubbles">
              <div className="home-hero-bubble home-hero-bubble-1" />
              <div className="home-hero-bubble home-hero-bubble-2" />
              <div className="home-hero-bubble home-hero-bubble-3" />
              <div className="home-hero-bubble home-hero-bubble-4" />
            </div>
          </div>
        </div>
        <div className="home-content">
          <div className="home-title-row">
            <h1 className="home-title">
              <span className="home-title-reinvent">Reinvent </span>
              <span className="home-title-whats-next">WHAT'S NEXT.</span>
            </h1>
            <button className="home-prompt-library" onClick={() => navigate('/marketplace')}>
              <span className="home-prompt-library-text">Prompt Library</span>
              <img src={`${BASE}/icons/arrow-3-1.svg`} alt="" style={{ width: 14, height: 2 }} />
            </button>
          </div>
          <div className="home-cards">
            <div className="home-card">
              <div className="home-card-border" />
              <div className="home-card-content">
                <img src={`${BASE}/icons/stars-01.svg`} alt="" className="home-card-icon" style={{ width: 31, height: 31 }} />
                <p className="home-card-text">
                  <span>Identify the </span>
                  <strong>next best move</strong>
                  <span> for your client and account​</span>
                </p>
              </div>
            </div>
            <div className="home-card">
              <div className="home-card-border" />
              <div className="home-card-content">
                <img src={`${BASE}/icons/stars-01.svg`} alt="" className="home-card-icon" style={{ width: 31, height: 31 }} />
                <p className="home-card-text">
                  <span>Surface </span>
                  <strong>white-space and growth opportunities</strong>
                  <span> </span>
                </p>
              </div>
            </div>
            <div className="home-card">
              <div className="home-card-border" />
              <div className="home-card-content">
                <img src={`${BASE}/icons/stars-01.svg`} alt="" className="home-card-icon" style={{ width: 31, height: 31 }} />
                <p className="home-card-text">
                  <span>Identify </span>
                  <strong>next-wave reinvention opportunities</strong>
                  <span> in client processes</span>
                </p>
              </div>
            </div>
          </div>
          <div className="home-pagination-dots">
            <span className={`home-dot ${activeSlide === 0 ? 'active' : ''}`} onClick={() => setActiveSlide(0)} />
            <span className={`home-dot ${activeSlide === 1 ? 'active' : ''}`} onClick={() => setActiveSlide(1)} />
            <span className={`home-dot ${activeSlide === 2 ? 'active' : ''}`} onClick={() => setActiveSlide(2)} />
          </div>
          <div className="home-chat-input-container">
            <input
              type="text"
              className="home-chat-input"
              placeholder="Ask anything"
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
            />
            <div className="home-chat-controls">
              <div className="home-chat-dropdowns">
                <div className="home-chat-dropdown">
                  <span className="home-chat-dropdown-text">{agentValue}</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: 18, height: 18 }} />
                </div>
                <div className="home-chat-dropdown">
                  <span className="home-chat-dropdown-text">{autoValue}</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: 18, height: 18 }} />
                </div>
              </div>
              <div className="home-chat-actions">
                <button className="home-chat-action-btn">
                  <img src={`${BASE}/icons/plus.svg`} alt="Add" style={{ width: 20, height: 20 }} />
                </button>
                <button className="home-chat-action-btn">
                  <img src={`${BASE}/icons/microphone-01.svg`} alt="Voice" style={{ width: 20, height: 20 }} />
                </button>
                <button className="home-chat-action-btn home-chat-send-btn">
                  <img src={`${BASE}/icons/arrow-3.svg`} alt="Send" style={{ width: 13, height: 13, transform: 'rotate(-90deg)' }} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
      <footer className="home-footer">
        <span className="home-footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
    </div>
  );
}