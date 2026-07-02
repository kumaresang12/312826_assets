import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, create_chat } from '../api-client';

const Homeid2237190Page: React.FC = () => {
  const navigate = useNavigate();
  const [chatInput, setChatInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false);
  const addMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (addMenuRef.current && !addMenuRef.current.contains(event.target as Node)) {
        setIsAddMenuOpen(false);
      }
    };
    if (isAddMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isAddMenuOpen]);

  const handleSubmitChat = async () => {
    if (!chatInput.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const chat = await create_chat({ initial_message: chatInput });
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmitChat();
    }
  };

  const handleAddMenuItemClick = (action: string) => {
    setIsAddMenuOpen(false);
    if (action === 'create-agent') {
      navigate('/agents/create');
    } else if (action === 'add-files') {
      console.log('Add files or photos');
    } else if (action === 'add-project') {
      navigate('/projects');
    } else if (action === 'add-connectors') {
      console.log('Add connectors');
    }
  };

  const hasInput = chatInput.trim().length > 0;

  return (
    <div className="home-page">
      <div className="home-bg-effects">
        <div className="bg-ellipse bg-ellipse-1"></div>
        <div className="bg-ellipse bg-ellipse-2"></div>
        <div className="bg-ellipse bg-ellipse-3"></div>
        <div className="bg-ellipse bg-ellipse-4"></div>
        <div className="bg-ellipse bg-ellipse-5"></div>
        <div className="bg-ellipse bg-ellipse-6"></div>
      </div>
      <div className="home-content">
        <div className="hero-orb-container">
          <div className="hero-orb-outer"></div>
          <div className="hero-orb-inner-1"></div>
          <div className="hero-orb-inner-2"></div>
          <div className="hero-orb-inner-3"></div>
          <div className="hero-orb-border"></div>
          <div className="hero-bubbles">
            <div className="hero-bubble hero-bubble-1"></div>
            <div className="hero-bubble hero-bubble-2"></div>
            <div className="hero-bubble hero-bubble-3"></div>
            <div className="hero-bubble hero-bubble-4"></div>
            <div className="hero-bubble-ring-1"></div>
            <div className="hero-bubble-ring-2"></div>
            <div className="hero-bubble-dot"></div>
          </div>
          <div className="hero-sparkle"></div>
        </div>
        <div className="hero-main">
          <div className="hero-header">
            <div className="hero-title-row">
              <span className="hero-title">Reinvent</span>
              <span className="hero-subtitle">What's Next.</span>
            </div>
            <button className="hero-library-link" onClick={() => navigate('/library')}>
              <span className="hero-library-text">Library</span>
              <img src={`${BASE}/icons/arrow-3.svg`} alt="Arrow" className="hero-library-arrow" />
            </button>
          </div>
          <div className="hero-cards">
            <div className="hero-card">
              <div className="hero-card-icon">
                <svg width="31" height="29" viewBox="0 0 31 29" fill="none">
                  <defs>
                    <linearGradient id="icon-grad-1" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#46AFB8" />
                      <stop offset="100%" stopColor="#D9A439" />
                    </linearGradient>
                  </defs>
                  <path d="M4 6H12M4 12H8M4 18H12M16 6V22M16 6L24 2V22L16 18" stroke="url(#icon-grad-1)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <span className="hero-card-text">
                Identify the <strong>next best move</strong> for your client and account​
              </span>
            </div>
            <div className="hero-card">
              <div className="hero-card-icon">
                <svg width="31" height="31" viewBox="0 0 31 31" fill="none">
                  <defs>
                    <linearGradient id="icon-grad-2" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#46AFB8" />
                      <stop offset="100%" stopColor="#D9A439" />
                    </linearGradient>
                  </defs>
                  <path d="M12 2L14 8L20 10L14 12L12 18L10 12L4 10L10 8L12 2Z" stroke="url(#icon-grad-2)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M22 14L23 17L26 18L23 19L22 22L21 19L18 18L21 17L22 14Z" stroke="url(#icon-grad-2)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M7 20L8 22L10 23L8 24L7 26L6 24L4 23L6 22L7 20Z" stroke="url(#icon-grad-2)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <span className="hero-card-text">
                Surface <strong>white-space and growth opportunities</strong>
              </span>
            </div>
            <div className="hero-card">
              <div className="hero-card-icon">
                <svg width="31" height="29" viewBox="0 0 31 29" fill="none">
                  <defs>
                    <linearGradient id="icon-grad-3" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#46AFB8" />
                      <stop offset="100%" stopColor="#D9A439" />
                    </linearGradient>
                  </defs>
                  <path d="M4 6H12M4 12H8M4 18H12M16 6V22M16 6L24 2V22L16 18" stroke="url(#icon-grad-3)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <span className="hero-card-text">
                Identify <strong>next-wave reinvention opportunities</strong> in client processes
              </span>
            </div>
          </div>
          <div className="hero-dots">
            <div className="hero-dot active"></div>
            <div className="hero-dot"></div>
            <div className="hero-dot"></div>
          </div>
          <div className="chat-box-wrapper" ref={addMenuRef}>
            <div className={`chat-box ${hasInput ? 'chat-box-active' : ''}`}>
              <div className="chat-box-top">
                <input
                  type="text"
                  className="chat-box-input"
                  placeholder="Ask anything..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                />
              </div>
              <div className="chat-box-bottom">
                <div className="chat-box-left">
                  <div className="chat-box-tag">
                    <span className="chat-box-tag-text">Agent</span>
                    <svg className="chat-box-tag-icon" width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path d="M3 5L6 8L9 5" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <div className="chat-box-tag">
                    <span className="chat-box-tag-text">Auto</span>
                    <svg className="chat-box-tag-icon" width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path d="M3 5L6 8L9 5" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </div>
                <div className="chat-box-right">
                  <button
                    className={`chat-box-btn ${isAddMenuOpen ? 'chat-box-btn-active' : ''}`}
                    title="Add attachment"
                    onClick={() => setIsAddMenuOpen(!isAddMenuOpen)}
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M8 3V13M3 8H13" stroke={isAddMenuOpen ? '#1D163D' : '#74777A'} strokeWidth="1" strokeLinecap="round" />
                    </svg>
                  </button>
                  <button className="chat-box-btn" title="Voice input">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <rect x="5" y="2" width="6" height="9" rx="3" stroke="#74777A" strokeWidth="1" />
                      <path d="M3 8C3 11 5 13 8 13C11 13 13 11 13 8" stroke="#74777A" strokeWidth="1" strokeLinecap="round" />
                      <path d="M8 13V15" stroke="#74777A" strokeWidth="1" strokeLinecap="round" />
                    </svg>
                  </button>
                  <button
                    className={`chat-box-btn ${hasInput ? 'chat-box-btn-send' : ''}`}
                    title="Send"
                    onClick={handleSubmitChat}
                    disabled={isSubmitting || !hasInput}
                  >
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path d="M6 11V1M6 1L2 5M6 1L10 5" stroke={hasInput ? '#FFFFFF' : '#74777A'} strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
            {isAddMenuOpen && (
              <div className="add-menu">
                <div className="add-menu-section">
                  <button className="add-menu-item" onClick={() => handleAddMenuItemClick('add-files')}>
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                      <path d="M17.5 8.77V14.17C17.5 17.5 16.67 18.33 13.33 18.33H6.67C3.33 18.33 2.5 17.5 2.5 14.17V5.83C2.5 2.5 3.33 1.67 6.67 1.67H7.92C9.17 1.67 9.44 2.03 9.92 2.67L11.17 4.33C11.47 4.75 11.67 5 12.5 5H13.33C16.67 5 17.5 5.83 17.5 9.17" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <span className="add-menu-item-text">Add files or photos</span>
                  </button>
                  <button className="add-menu-item" onClick={() => handleAddMenuItemClick('add-project')}>
                    <img src={`${BASE}/icons/vector.svg`} alt="Project" style={{ width: '17px', height: '14px' }} />
                    <span className="add-menu-item-text">Add to project</span>
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" style={{ marginLeft: 'auto' }}>
                      <path d="M7.5 5L12.5 10L7.5 15" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </div>
                <div className="add-menu-divider"></div>
                <div className="add-menu-section">
                  <button className="add-menu-item add-menu-item-highlight" onClick={() => handleAddMenuItemClick('create-agent')}>
                    <div className="add-menu-agent-icon">
                      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                        <rect x="4" y="1" width="12" height="9" rx="5" stroke="#1D163D" strokeWidth="1"/>
                        <rect x="2" y="12" width="16" height="7" rx="5" stroke="#1D163D" strokeWidth="1"/>
                        <rect x="7" y="5" width="2" height="2" rx="1" fill="#1D163D"/>
                        <rect x="11" y="5" width="2" height="2" rx="1" fill="#1D163D"/>
                      </svg>
                    </div>
                    <span className="add-menu-item-text add-menu-item-text-dark">Create an Agent</span>
                  </button>
                  <button className="add-menu-item add-menu-item-disabled" onClick={() => handleAddMenuItemClick('add-connectors')}>
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" style={{ transform: 'rotate(180deg)' }}>
                      <path d="M14.19 10.7987L12.03 12.9587C10.89 14.0987 9.06 14.0987 7.93 12.9587L5.77 10.7987" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M5.77 9.20129L7.93 7.04129C9.07 5.90129 10.9 5.90129 12.03 7.04129L14.19 9.20129" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M6.97 7.97L3.73 4.73" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M13.03 12.03L16.27 15.27" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <span className="add-menu-item-text add-menu-item-text-muted">Add Connectors</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="footer-copyright">© 2026 Accenture. All rights reserved.</div>
      </div>
    </div>
  );
};

export default Homeid2237190Page;