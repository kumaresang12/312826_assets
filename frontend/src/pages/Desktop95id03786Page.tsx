import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_projects, get_chats, create_chat } from '../api-client';
import type { ProjectResponse, ChatResponse } from '../types';

const Desktop95Page: React.FC = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [chats, setChats] = useState<ChatResponse[]>([]);
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);
  const [archivesExpanded, setArchivesExpanded] = useState(false);
  const [askInput, setAskInput] = useState('');
  const [agentType, setAgentType] = useState('Agent');
  const [autoMode, setAutoMode] = useState('Auto');
  const [carouselIndex, setCarouselIndex] = useState(0);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [projectsRes, chatsRes] = await Promise.all([
          get_projects({ page_size: 4 }),
          get_chats({ page_size: 4, is_archived: false })
        ]);
        setProjects(projectsRes.items);
        setChats(chatsRes.items);
      } catch (e) {
        console.error('Failed to load data:', e);
      }
    };
    loadData();
  }, []);

  const handleStartChat = async () => {
    if (!askInput.trim()) return;
    try {
      const newChat = await create_chat({ title: 'New Chat', initial_message: askInput });
      navigate(`/chats/${newChat.id}`);
    } catch (e) {
      console.error('Failed to create chat:', e);
    }
  };

  const starterCards = [
    { text: 'Identify the next best move for your client and account' },
    { text: 'Surface white-space and growth opportunities' },
    { text: 'Identify next-wave reinvention opportunities in client processes' }
  ];

  return (
    <div className="home-page">
      <div className="home-bg-effects">
        <div className="bg-ellipse bg-ellipse-1" />
        <div className="bg-ellipse bg-ellipse-2" />
        <div className="bg-ellipse bg-ellipse-3" />
        <div className="bg-ellipse bg-ellipse-4" />
        <div className="bg-ellipse bg-ellipse-5" />
        <div className="bg-vector bg-vector-1" />
        <div className="bg-vector bg-vector-2" />
        <div className="bg-vector bg-vector-3" />
        <div className="bg-bubble-group">
          <div className="bg-bubble bg-bubble-1" />
          <div className="bg-bubble bg-bubble-2" />
          <div className="bg-bubble bg-bubble-3" />
          <div className="bg-bubble bg-bubble-4" />
          <div className="bg-bubble bg-bubble-5" />
          <div className="bg-bubble bg-bubble-6" />
        </div>
      </div>
      <header className="home-header">
        <div className="home-header-logo">
          <img src={`${BASE}/icons/group-2061-3.svg`} alt="Logo" className="home-logo-icon" />
          <span className="home-logo-text">
            <span className="home-logo-re">RE</span>
            <span className="home-logo-invention">INVENTION.AI</span>
          </span>
        </div>
        <div className="home-header-actions">
          <button className="home-header-btn">
            <img src={`${BASE}/icons/search-lg.svg`} alt="Search" style={{ width: 20, height: 20 }} />
          </button>
          <button className="home-header-btn">
            <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" style={{ width: 20, height: 20 }} />
          </button>
          <button className="home-header-btn home-header-btn-notification">
            <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" style={{ width: 20, height: 20 }} />
            <span className="home-notification-dot" />
          </button>
        </div>
      </header>
      <aside className="home-sidebar">
        <div className="home-sidebar-top">
          <div className="home-sidebar-nav">
            <button className="home-sidebar-nav-item active" onClick={() => navigate('/ai-starters')}>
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
        <div className="home-sidebar-middle">
          <div className="home-sidebar-divider" />
          <div className="home-sidebar-section">
            <button className="home-sidebar-section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span className="home-sidebar-section-title">Projects</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="Toggle" className="home-sidebar-chevron" style={{ transform: projectsExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }} />
            </button>
            {projectsExpanded && (
              <div className="home-sidebar-section-list">
                <button className="home-sidebar-section-item" onClick={() => navigate('/projects')}>
                  <img src={`${BASE}/icons/folder-plus.svg`} alt="Create" style={{ width: 14, height: 14 }} />
                  <span className="home-sidebar-section-text">Create Project</span>
                </button>
                {projects.slice(0, 3).map((project) => (
                  <button key={project.id} className="home-sidebar-section-item" onClick={() => navigate(`/projects/${project.id}`)}>
                    <img src={`${BASE}/icons/folder-check.svg`} alt="Project" style={{ width: 14, height: 14 }} />
                    <span className="home-sidebar-section-text">{project.name.length > 22 ? project.name.slice(0, 22) + '...' : project.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="home-sidebar-divider" />
          <div className="home-sidebar-section">
            <button className="home-sidebar-section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span className="home-sidebar-section-title">Recent Chats</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="Toggle" className="home-sidebar-chevron" style={{ transform: chatsExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }} />
            </button>
            {chatsExpanded && (
              <div className="home-sidebar-section-list">
                <button className="home-sidebar-section-item" onClick={() => navigate('/chats')}>
                  <img src={`${BASE}/icons/message-plus-circle.svg`} alt="New Chat" style={{ width: 14, height: 14 }} />
                  <span className="home-sidebar-section-text">Start new chat</span>
                </button>
                {chats.slice(0, 3).map((chat) => (
                  <button key={chat.id} className="home-sidebar-section-item" onClick={() => navigate(`/chats/${chat.id}`)}>
                    <img src={`${BASE}/icons/message-circle-01.svg`} alt="Chat" style={{ width: 14, height: 14 }} />
                    <span className="home-sidebar-section-text">{chat.title.length > 22 ? chat.title.slice(0, 22) + '...' : chat.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="home-sidebar-divider" />
          <div className="home-sidebar-section">
            <button className="home-sidebar-section-header" onClick={() => setArchivesExpanded(!archivesExpanded)}>
              <span className="home-sidebar-section-title">Archives</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="Toggle" className="home-sidebar-chevron" style={{ transform: archivesExpanded ? 'rotate(90deg)' : 'rotate(-90deg)' }} />
            </button>
          </div>
        </div>
        <div className="home-sidebar-bottom">
          <div className="home-sidebar-user">
            <div className="home-user-avatar">
              <div className="home-user-avatar-img" />
              <span className="home-user-status" />
            </div>
            <div className="home-user-info">
              <span className="home-user-name">Matthew Hogger</span>
              <span className="home-user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </aside>
      <main className="home-main">
        <div className="home-content">
          <div className="home-hero">
            <h1 className="home-hero-title">
              <span className="home-hero-reinvent">Reinvent</span>
              <span className="home-hero-subtitle">What's Next.</span>
            </h1>
            <button className="home-prompt-library" onClick={() => {}}>
              <span>Prompt Library</span>
              <img src={`${BASE}/icons/arrow-3-1.svg`} alt="Arrow" style={{ width: 14, height: 14 }} />
            </button>
          </div>
          <div className="home-starter-cards">
            {starterCards.map((card, idx) => (
              <div key={idx} className="home-starter-card">
                <div className="home-starter-card-inner">
                  <div className="home-starter-icon">
                    <img src={`${BASE}/icons/stars-01.svg`} alt="Stars" style={{ width: 26, height: 26 }} />
                  </div>
                  <p className="home-starter-text">{card.text}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="home-carousel-dots">
            {[0, 1, 2].map((idx) => (
              <button key={idx} className={`home-carousel-dot ${carouselIndex === idx ? 'active' : ''}`} onClick={() => setCarouselIndex(idx)} />
            ))}
          </div>
          <div className="home-ask-container">
            <div className="home-ask-input-wrapper">
              <input
                type="text"
                className="home-ask-input"
                placeholder="Ask anything"
                value={askInput}
                onChange={(e) => setAskInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleStartChat()}
              />
              <div className="home-ask-controls">
                <div className="home-ask-dropdown">
                  <span>{agentType}</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="Dropdown" style={{ width: 18, height: 18 }} />
                </div>
                <div className="home-ask-dropdown">
                  <span>{autoMode}</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="Dropdown" style={{ width: 18, height: 18 }} />
                </div>
              </div>
              <div className="home-ask-actions">
                <button className="home-ask-action-btn">
                  <img src={`${BASE}/icons/plus.svg`} alt="Add" style={{ width: 20, height: 20 }} />
                </button>
                <button className="home-ask-action-btn">
                  <img src={`${BASE}/icons/microphone-01.svg`} alt="Mic" style={{ width: 20, height: 20 }} />
                </button>
                <button className="home-ask-action-btn home-ask-send" onClick={handleStartChat}>
                  <img src={`${BASE}/icons/arrow-3.svg`} alt="Send" style={{ width: 13, height: 13 }} />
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
};

export default Desktop95Page;