import React, { useState } from 'react';
export default function DashboardPage() {
  const [activeCard, setActiveCard] = useState(0);
  const cards = [
    { text: 'Identify the ', bold: 'next best move', rest: ' for your client and account' },
    { text: 'Surface ', bold: 'white-space and growth opportunities', rest: '' },
    { text: 'Identify ', bold: 'next-wave reinvention opportunities', rest: ' in client processes' }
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
      </div>
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="dashboard-hero-text" style={{ position: 'relative' }}>
            <span className="dashboard-hero-title">Reinvent </span>
            <span className="dashboard-hero-subtitle">What's Next.</span>
            <div className="dashboard-prompt-library">
              <span className="dashboard-prompt-library-text">Prompt Library</span>
              <img src="/icons/arrow-3-1.svg" alt="arrow" className="dashboard-prompt-library-arrow" />
            </div>
          </div>
          <div className="dashboard-cards">
            {cards.map((card, idx) => (
              <div key={idx} className="dashboard-card" onClick={() => setActiveCard(idx)}>
                <div className="dashboard-card-border" style={{ background: 'linear-gradient(135deg, #46AFB8, #E5B659)', WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)', WebkitMaskComposite: 'xor', maskComposite: 'exclude', padding: '1px', borderRadius: '11px', position: 'absolute', top: '9px', left: '9px', width: '307px', height: '127px', pointerEvents: 'none' }} />
                <img src="/icons/stars-01.svg" alt="stars" className="dashboard-card-icon" />
                <div className="dashboard-card-text">
                  <span>{card.text}</span>
                  <strong>{card.bold}</strong>
                  <span>{card.rest}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="dashboard-dots">
            {[0, 1, 2].map(idx => (
              <div key={idx} className={`dashboard-dot ${activeCard === idx ? 'active' : ''}`} onClick={() => setActiveCard(idx)} />
            ))}
          </div>
        </div>
        <div className="dashboard-chat-input">
          <span className="dashboard-chat-placeholder">Ask anything</span>
          <div className="dashboard-chat-controls">
            <div className="dashboard-chat-dropdown">
              <span className="dashboard-chat-dropdown-text">Agent</span>
              <img src="/icons/chevron-down.svg" alt="chevron" className="dashboard-chat-dropdown-icon" />
            </div>
            <div className="dashboard-chat-dropdown">
              <span className="dashboard-chat-dropdown-text">Auto</span>
              <img src="/icons/chevron-down.svg" alt="chevron" className="dashboard-chat-dropdown-icon" />
            </div>
          </div>
          <div className="dashboard-chat-actions">
            <button className="dashboard-chat-action-btn">
              <img src="/icons/plus.svg" alt="plus" />
            </button>
            <button className="dashboard-chat-action-btn">
              <img src="/icons/microphone-01.svg" alt="microphone" />
            </button>
            <button className="dashboard-chat-action-btn">
              <img src="/icons/arrow-3.svg" alt="send" />
            </button>
          </div>
        </div>
      </div>
      <div className="dashboard-footer">© 2026 Accenture. All rights reserved.</div>
    </div>
  );
}