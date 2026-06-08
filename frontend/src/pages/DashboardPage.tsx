import { useState } from 'react';
export default function DashboardPage() {
  const [activeSlide] = useState(0);
  const [agentDropdown, setAgentDropdown] = useState(false);
  const [modeDropdown, setModeDropdown] = useState(false);
  const cards = [
    { text: 'Identify the ', highlight: 'next best move', rest: ' for your client and account' },
    { text: 'Surface ', highlight: 'white-space and growth opportunities', rest: '' },
    { text: 'Identify ', highlight: 'next-wave reinvention opportunities', rest: ' in client processes' }
  ];
  return (
    <div className="dashboard-page">
      <div className="dashboard-bg">
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-1" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-2" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-3" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-4" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-5" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-6" />
        <div className="dashboard-bg-shape dashboard-bg-shape-1" />
        <div className="dashboard-bg-shape dashboard-bg-shape-2" />
        <div className="dashboard-bg-orb">
          <div className="dashboard-bg-orb-inner dashboard-bg-orb-1" />
          <div className="dashboard-bg-orb-inner dashboard-bg-orb-2" />
          <div className="dashboard-bg-orb-inner dashboard-bg-orb-3" />
        </div>
      </div>
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="dashboard-hero-title">
            <span className="dashboard-hero-reinvent">Reinvent </span>
          </div>
          <div className="dashboard-hero-subtitle">What's Next.</div>
        </div>
        <a href="#" className="dashboard-prompt-link">
          <span className="dashboard-prompt-link-text">Prompt Library</span>
          <svg width="14" height="2" viewBox="0 0 14 2" fill="none">
            <path d="M0 1H14" stroke="#46AFB8" strokeWidth="2"/>
            <path d="M10 1L14 1" stroke="#46AFB8" strokeWidth="2"/>
          </svg>
        </a>
        <div className="dashboard-cards">
          <svg width="0" height="0">
            <defs>
              <linearGradient id="cardIconGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#46AFB8"/>
                <stop offset="100%" stopColor="#D9A439"/>
              </linearGradient>
            </defs>
          </svg>
          {cards.map((card, idx) => (
            <div key={idx} className="dashboard-card">
              <div className="dashboard-card-border" />
              <div className="dashboard-card-icon">
                <svg viewBox="0 0 26 26" fill="none" stroke="url(#cardIconGrad)">
                  <path d="M13 2L15.5 8.5L22 9L17 14L18.5 21L13 17.5L7.5 21L9 14L4 9L10.5 8.5L13 2Z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <p className="dashboard-card-text">
                {card.text}<strong>{card.highlight}</strong>{card.rest}
              </p>
            </div>
          ))}
        </div>
        <div className="dashboard-dots">
          {[0, 1, 2].map(i => (
            <div key={i} className={`dashboard-dot ${i === activeSlide ? 'active' : ''}`} />
          ))}
        </div>
        <div className="dashboard-chat-input">
          <div className="dashboard-chat-placeholder">Ask anything</div>
          <div className="dashboard-chat-controls">
            <div className="dashboard-chat-dropdowns">
              <button className="dashboard-chat-dropdown" onClick={() => setAgentDropdown(!agentDropdown)}>
                <span>Agent</span>
                <svg viewBox="0 0 18 18"><path d="M4.5 6.75L9 11.25L13.5 6.75" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
              <button className="dashboard-chat-dropdown" onClick={() => setModeDropdown(!modeDropdown)}>
                <span>Auto</span>
                <svg viewBox="0 0 18 18"><path d="M4.5 6.75L9 11.25L13.5 6.75" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            </div>
            <div className="dashboard-chat-actions">
              <button className="dashboard-chat-action-btn" title="Add">
                <svg viewBox="0 0 12 12"><path d="M6 1V11M1 6H11" strokeLinecap="round"/></svg>
              </button>
              <button className="dashboard-chat-action-btn" title="Voice" style={{ marginLeft: 8 }}>
                <svg viewBox="0 0 12 17"><path d="M6 1V10M6 10C4.34315 10 3 8.65685 3 7V4M6 10C7.65685 10 9 8.65685 9 7V4M1 7C1 10.3137 3.68629 13 7 13M11 7C11 10.3137 8.31371 13 5 13M6 13V16" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
              <button className="dashboard-chat-action-btn send" title="Send" style={{ marginLeft: 8 }}>
                <svg viewBox="0 0 13 13"><path d="M6.5 1V12M6.5 1L1 6.5M6.5 1L12 6.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="dashboard-footer">
        <span className="dashboard-footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
    </div>
  );
}