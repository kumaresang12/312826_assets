import React, { useState } from 'react';
import { BASE } from '../api-client';
export default function AIStartersPage() {
  const [activeCard] = useState(0);
  return (
    <div className="ai-starters-page">
      <div className="ai-starters-content">
        <div className="ai-starters-header">
          <h1 className="ai-starters-title">Reinvent </h1>
          <span className="ai-starters-subtitle">What's Next.</span>
          <a className="ai-starters-prompt-link" href="#">
            <span className="ai-starters-prompt-link-text">Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" style={{ width: 14, height: 0, borderTop: '2px solid #46AFB8' }} />
          </a>
        </div>
        <div className="ai-starters-cards">
          <div className="ai-starters-card">
            <div className="ai-starters-card-content">
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="ai-starters-card-icon" />
              <p className="ai-starters-card-text">
                Identify the <span className="ai-starters-card-text-bold">next best move</span> for your client and account
              </p>
            </div>
          </div>
          <div className="ai-starters-card">
            <div className="ai-starters-card-content">
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="ai-starters-card-icon" />
              <p className="ai-starters-card-text">
                Surface <span className="ai-starters-card-text-bold">white-space and growth opportunities</span>
              </p>
            </div>
          </div>
          <div className="ai-starters-card">
            <div className="ai-starters-card-content">
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="ai-starters-card-icon" />
              <p className="ai-starters-card-text">
                Identify <span className="ai-starters-card-text-bold">next-wave reinvention opportunities</span> in client processes
              </p>
            </div>
          </div>
        </div>
        <div className="ai-starters-dots">
          <div className={`ai-starters-dot ${activeCard === 0 ? 'active' : ''}`} />
          <div className={`ai-starters-dot ${activeCard === 1 ? 'active' : ''}`} />
          <div className={`ai-starters-dot ${activeCard === 2 ? 'active' : ''}`} />
        </div>
        <div className="ai-starters-input-container">
          <span className="ai-starters-input-placeholder">Ask anything</span>
          <div className="ai-starters-input-bottom">
            <div className="ai-starters-input-selects">
              <div className="ai-starters-input-select">
                <span className="ai-starters-input-select-text">Agent</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="ai-starters-input-select-icon" />
              </div>
              <div className="ai-starters-input-select">
                <span className="ai-starters-input-select-text">Auto</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="ai-starters-input-select-icon" />
              </div>
            </div>
            <div className="ai-starters-input-actions">
              <button className="ai-starters-input-action">
                <img src={`${BASE}/icons/plus.svg`} alt="plus" />
              </button>
              <button className="ai-starters-input-action">
                <img src={`${BASE}/icons/microphone-01.svg`} alt="microphone" />
              </button>
              <button className="ai-starters-input-action">
                <img src={`${BASE}/icons/arrow-3.svg`} alt="send" style={{ transform: 'rotate(-90deg)' }} />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="ai-starters-footer">
        <span className="ai-starters-footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
    </div>
  );
}