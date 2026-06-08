import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
const AIStartersPage: React.FC = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [agent, setAgent] = useState('Agent');
  const [mode, setMode] = useState('Auto');
  const [activeCard, setActiveCard] = useState(0);
  const cards = [
    { title: 'Identify the', highlight: 'next best move', rest: 'for your client and account' },
    { title: 'Surface', highlight: 'white-space and growth opportunities', rest: '' },
    { title: 'Identify', highlight: 'next-wave reinvention opportunities', rest: 'in client processes' },
  ];
  const handleSubmit = () => {
    if (query.trim()) {
      console.log('Query:', query, 'Agent:', agent, 'Mode:', mode);
    }
  };
  return (
    <div className="ai-starters-page">
      <div className="ai-starters-bg">
        <div className="ai-bg-ellipse ai-bg-1" />
        <div className="ai-bg-ellipse ai-bg-2" />
        <div className="ai-bg-ellipse ai-bg-3" />
        <div className="ai-bg-ellipse ai-bg-4" />
        <div className="ai-bg-ellipse ai-bg-5" />
        <div className="ai-bg-vector ai-bg-6" />
        <div className="ai-bg-vector ai-bg-7" />
      </div>
      <div className="ai-starters-content">
        <div className="ai-hero-section">
          <div className="ai-hero-decoration">
            <div className="ai-decoration-ring" />
            <div className="ai-decoration-inner" />
            <div className="ai-decoration-bubbles">
              <span className="bubble b1" />
              <span className="bubble b2" />
              <span className="bubble b3" />
            </div>
          </div>
          <div className="ai-hero-text">
            <h1 className="ai-hero-title">Reinvent </h1>
            <span className="ai-hero-subtitle">WHAT'S NEXT.</span>
          </div>
          <button className="ai-prompt-library" onClick={() => navigate('/prompts')}>
            <span>Prompt Library</span>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M2 7H12M12 7L8 3M12 7L8 11" stroke="var(--color-ai-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
        <div className="ai-cards-section">
          {cards.map((card, idx) => (
            <div key={idx} className="ai-feature-card" onClick={() => setActiveCard(idx)}>
              <div className="ai-card-border" />
              <div className="ai-card-content">
                <div className="ai-card-icon">
                  <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
                    <path d="M13 2L15.5 9.5L23 12L15.5 14.5L13 22L10.5 14.5L3 12L10.5 9.5L13 2Z" stroke="url(#starGrad)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M20 3L21 6L24 7L21 8L20 11L19 8L16 7L19 6L20 3Z" stroke="url(#starGrad2)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    <defs>
                      <linearGradient id="starGrad" x1="3" y1="2" x2="23" y2="22"><stop stopColor="#46AFB8"/><stop offset="1" stopColor="#D9A439"/></linearGradient>
                      <linearGradient id="starGrad2" x1="16" y1="3" x2="24" y2="11"><stop stopColor="#46AFB8"/><stop offset="1" stopColor="#D9A439"/></linearGradient>
                    </defs>
                  </svg>
                </div>
                <p className="ai-card-text">
                  {card.title} <strong>{card.highlight}</strong>{card.rest ? ` ${card.rest}` : ''}
                </p>
              </div>
            </div>
          ))}
        </div>
        <div className="ai-carousel-dots">
          {[0, 1, 2].map(idx => (
            <span key={idx} className={`ai-dot ${activeCard === idx ? 'active' : ''}`} onClick={() => setActiveCard(idx)} />
          ))}
        </div>
        <div className="ai-chat-container">
          <div className="ai-chat-input-wrapper">
            <input
              type="text"
              className="ai-chat-input"
              placeholder="Ask anything"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            />
            <div className="ai-chat-controls">
              <div className="ai-dropdown-group">
                <div className="ai-dropdown">
                  <span>{agent}</span>
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                    <path d="M5 7L9 11L13 7" stroke="var(--color-secondary-text)" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                </div>
                <div className="ai-dropdown">
                  <span>{mode}</span>
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                    <path d="M5 7L9 11L13 7" stroke="var(--color-secondary-text)" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                </div>
              </div>
              <div className="ai-action-buttons">
                <button className="ai-action-btn" aria-label="Add">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M10 4V16M4 10H16" stroke="var(--color-secondary-text)" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                </button>
                <button className="ai-action-btn" aria-label="Voice">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M10 2V12M10 12C8.34315 12 7 10.6569 7 9V5C7 3.34315 8.34315 2 10 2C11.6569 2 13 3.34315 13 5V9C13 10.6569 11.6569 12 10 12Z" stroke="var(--color-secondary-text)" strokeWidth="1.5" strokeLinecap="round"/>
                    <path d="M5 9C5 11.7614 7.23858 14 10 14C12.7614 14 15 11.7614 15 9" stroke="var(--color-secondary-text)" strokeWidth="1.5" strokeLinecap="round"/>
                    <path d="M10 14V18" stroke="var(--color-secondary-text)" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                </button>
                <button className="ai-action-btn ai-send-btn" aria-label="Send" onClick={handleSubmit}>
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M10 16V4M10 4L5 9M10 4L15 9" stroke="var(--color-secondary-text)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default AIStartersPage;