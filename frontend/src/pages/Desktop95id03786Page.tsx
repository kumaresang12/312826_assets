import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, get_dashboard_summary } from '../api-client';
import type { DashboardSummaryResponse } from '../types';

const Desktop95Page: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [chatsExpanded, setChatsExpanded] = useState(true);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        setIsLoading(true);
        const data = await get_dashboard_summary();
        setSummary(data);
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchSummary();
  }, []);

  const handleRetry = () => {
    setError(null);
    setIsLoading(true);
    get_dashboard_summary()
      .then(setSummary)
      .catch((e) => setError((e as Error).message))
      .finally(() => setIsLoading(false));
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <Layout>
      <div className="sidebar">
        <div className="sidebar-content">
          <div className="sidebar-nav-icons">
            <button className="ai-starter-btn">
              <img src={`${BASE}/icons/stars-01.svg`} alt="AI Starters" style={{ width: '22px', height: '22px' }} />
            </button>
            <div className="nav-menus">
              <img src={`${BASE}/icons/home-05.svg`} alt="Dashboard" onClick={() => navigate('/')} style={{ cursor: 'pointer' }} />
              <img src={`${BASE}/icons/clipboard-check.svg`} alt="Worklist" onClick={() => navigate('/worklist')} style={{ cursor: 'pointer' }} />
              <img src={`${BASE}/icons/grid-01.svg`} alt="Marketplace" onClick={() => navigate('/marketplace')} style={{ cursor: 'pointer' }} />
              <img src={`${BASE}/icons/layers-three-02.svg`} alt="Favorites" onClick={() => navigate('/favorites')} style={{ cursor: 'pointer' }} />
            </div>
          </div>
          <div className="sidebar-labels">
            <span className={`sidebar-label ${isActive('/') ? 'active' : 'inactive'}`} onClick={() => navigate('/')} style={{ marginBottom: '30px' }}>AI Starters</span>
            <span className={`sidebar-label ${isActive('/') ? 'inactive' : 'inactive'}`} onClick={() => navigate('/')} style={{ marginBottom: '29px' }}>Dashboard</span>
            <span className={`sidebar-label ${isActive('/worklist') ? 'active' : 'inactive'}`} onClick={() => navigate('/worklist')} style={{ marginBottom: '30px' }}>Worklist</span>
            <span className={`sidebar-label ${isActive('/marketplace') ? 'active' : 'inactive'}`} onClick={() => navigate('/marketplace')} style={{ marginBottom: '31px' }}>Marketplace</span>
            <span className={`sidebar-label ${isActive('/favorites') ? 'active' : 'inactive'}`} onClick={() => navigate('/favorites')}>Favorites</span>
          </div>
          <div className="sidebar-section" style={{ marginTop: '187px' }}>
            <div className="section-header" onClick={() => setProjectsExpanded(!projectsExpanded)}>
              <span className="section-title">Projects</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" style={{ width: '16px', height: '16px', transform: projectsExpanded ? 'rotate(180deg)' : 'none' }} />
            </div>
            {projectsExpanded && (
              <div className="section-items" style={{ marginTop: '9px' }}>
                <div className="section-item" onClick={() => navigate('/projects')}>
                  <img src={`${BASE}/icons/folder-plus.svg`} alt="create" style={{ width: '14px', height: '14px' }} />
                  <span>Create Project</span>
                </div>
                <div className="section-item">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="project" style={{ width: '14px', height: '14px' }} />
                  <span>Technology Reinvention ...</span>
                </div>
                <div className="section-item">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="project" style={{ width: '14px', height: '14px' }} />
                  <span>Technology Reinvention ...</span>
                </div>
                <div className="section-item">
                  <img src={`${BASE}/icons/folder-check.svg`} alt="project" style={{ width: '14px', height: '14px' }} />
                  <span>Technology Reinvention ...</span>
                </div>
              </div>
            )}
          </div>
          <div className="sidebar-section" style={{ marginTop: '17px' }}>
            <div className="section-header" onClick={() => setChatsExpanded(!chatsExpanded)}>
              <span className="section-title">Recent Chats</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" style={{ width: '16px', height: '16px', transform: chatsExpanded ? 'rotate(180deg)' : 'none' }} />
            </div>
            {chatsExpanded && (
              <div className="section-items" style={{ marginTop: '9px' }}>
                <div className="section-item">
                  <img src={`${BASE}/icons/message-plus-circle.svg`} alt="new chat" style={{ width: '14px', height: '14px' }} />
                  <span>Start new chat</span>
                </div>
                <div className="section-item">
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" style={{ width: '14px', height: '14px' }} />
                  <span>Technology Reinvention ...</span>
                </div>
                <div className="section-item">
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" style={{ width: '14px', height: '14px' }} />
                  <span>Technology Reinvention ...</span>
                </div>
                <div className="section-item">
                  <img src={`${BASE}/icons/message-circle-01.svg`} alt="chat" style={{ width: '14px', height: '14px' }} />
                  <span>Technology Reinvention ...</span>
                </div>
              </div>
            )}
            <div className="archives-section">
              <div className="archives-header">
                <span>Archives</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" style={{ width: '16px', height: '16px', transform: 'rotate(-90deg)' }} />
              </div>
            </div>
          </div>
          <div className="sidebar-user">
            <div className="user-avatar">
              <div className="user-status" />
            </div>
            <div className="user-info">
              <span className="user-name">Matthew Hogger</span>
              <span className="user-role">Solution Architect</span>
            </div>
          </div>
        </div>
      </div>
      <div className="main-wrapper">
        <div className="topbar">
          <div className="logo-section">
            <div className="logo-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="11" stroke="url(#grad1)" strokeWidth="3" fill="white" />
                <circle cx="12" cy="12" r="5" stroke="url(#grad1)" strokeWidth="4" fill="white" />
                <defs>
                  <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#46AFB8" />
                    <stop offset="100%" stopColor="#D9A439" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <span className="logo-text">
              <span className="logo-text-bold">RE</span>
              <span className="logo-text-light">INVENTION.AI</span>
            </span>
          </div>
          <div className="topbar-actions">
            <button className="action-btn">
              <img src={`${BASE}/icons/search-lg.svg`} alt="Search" style={{ width: '20px', height: '20px' }} />
            </button>
            <button className="action-btn">
              <img src={`${BASE}/icons/moon-01.svg`} alt="Theme" style={{ width: '20px', height: '20px' }} />
            </button>
            <button className="action-btn">
              <img src={`${BASE}/icons/bell-01.svg`} alt="Notifications" style={{ width: '20px', height: '20px' }} />
              <div className="notification-dot" />
            </button>
          </div>
        </div>
        <div className="main-content">
          <div className="background-effects">
            <div className="bg-ellipse ellipse-1" />
            <div className="bg-ellipse ellipse-2" />
            <div className="bg-ellipse ellipse-3" />
            <div className="bg-ellipse ellipse-4" />
            <div className="bg-ellipse ellipse-5" />
            <div className="bg-ellipse ellipse-6" />
            <div className="bg-vector vector-1" />
            <div className="bubble-group">
              <div className="bubble-main" />
              <div className="bubble-core" />
              <div className="bubble-inner" />
              <div className="bubble-ring-outer" />
              <div className="bubble-ring-inner" />
              <div className="bubble-highlight" />
            </div>
            <div className="decorative-bubbles">
              <div className="deco-bubble deco-1" />
              <div className="deco-bubble deco-2" />
              <div className="deco-bubble deco-3" />
              <div className="deco-bubble deco-4" />
              <div className="deco-ring-1" />
              <div className="deco-ring-2" />
              <div className="deco-dot" />
            </div>
          </div>
          <div className="content-area">
            {error && (
              <div className="error-banner" style={{ marginBottom: '20px', width: '1020px' }}>
                <span>{error}</span>
                <button onClick={handleRetry}>Retry</button>
              </div>
            )}
            {isLoading && !error && (
              <div style={{ width: '1020px' }}>
                <div className="loading-skeleton" style={{ height: '94px', width: '269px', marginBottom: '114px' }} />
                <div style={{ display: 'flex', gap: '24px' }}>
                  <div className="loading-skeleton" style={{ height: '144px', width: '324px' }} />
                  <div className="loading-skeleton" style={{ height: '144px', width: '323px' }} />
                  <div className="loading-skeleton" style={{ height: '144px', width: '324px' }} />
                </div>
              </div>
            )}
            {!isLoading && !error && (
              <>
                <div className="hero-section" style={{ position: 'relative', width: '1020px' }}>
                  <div className="hero-title-row">
                    <span className="hero-title">Reinvent </span>
                    <span className="hero-subtitle">What's Next.</span>
                  </div>
                  <div className="prompt-library-link">
                    <span>Prompt Library</span>
                    <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" style={{ width: '14px', height: '2px' }} />
                  </div>
                </div>
                <div className="feature-cards">
                  <div className="feature-card">
                    <img className="feature-icon" src={`${BASE}/icons/stars-01.svg`} alt="stars" style={{ width: '31px', height: '31px' }} />
                    <p className="feature-text">
                      Identify the <strong>next best move</strong> for your client and account
                    </p>
                  </div>
                  <div className="feature-card">
                    <img className="feature-icon" src={`${BASE}/icons/stars-01.svg`} alt="stars" style={{ width: '31px', height: '31px' }} />
                    <p className="feature-text">
                      Surface <strong>white-space and growth opportunities</strong>
                    </p>
                  </div>
                  <div className="feature-card">
                    <img className="feature-icon" src={`${BASE}/icons/stars-01.svg`} alt="stars" style={{ width: '31px', height: '31px' }} />
                    <p className="feature-text">
                      Identify <strong>next-wave reinvention opportunities</strong> in client processes
                    </p>
                  </div>
                </div>
                <div className="carousel-dots">
                  <div className="carousel-dot active" />
                  <div className="carousel-dot" />
                  <div className="carousel-dot" />
                </div>
                <div className="chat-input-section">
                  <div className="chat-input-container">
                    <span className="chat-placeholder">Ask anything</span>
                    <div className="chat-controls">
                      <div className="chat-dropdowns">
                        <div className="chat-dropdown agent">
                          <span>Agent</span>
                          <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" style={{ width: '18px', height: '18px' }} />
                        </div>
                        <div className="chat-dropdown auto">
                          <span>Auto</span>
                          <img src={`${BASE}/icons/chevron-down.svg`} alt="expand" style={{ width: '18px', height: '18px' }} />
                        </div>
                      </div>
                      <div className="chat-actions">
                        <button className="chat-action-btn">
                          <img src={`${BASE}/icons/plus.svg`} alt="add" style={{ width: '20px', height: '20px' }} />
                        </button>
                        <button className="chat-action-btn">
                          <img src={`${BASE}/icons/microphone-01.svg`} alt="mic" style={{ width: '20px', height: '20px' }} />
                        </button>
                        <button className="chat-action-btn send">
                          <img src={`${BASE}/icons/arrow-3.svg`} alt="send" style={{ width: '13px', height: '13px' }} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
          <span className="footer">© 2026 Accenture. All rights reserved.</span>
        </div>
      </div>
    </Layout>
  );
};

export default Desktop95Page;