import React from 'react';
import { BASE } from '../api-client';

export default function DashboardPage() {
  return (
    <div className="dashboard-page">
      <div className="dashboard-bg-effects">
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-1" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-2" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-3" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-4" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-5" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-6" />
      </div>
      <div className="dashboard-orb-container">
        <div className="dashboard-orb-glow" />
        <div className="dashboard-orb-inner-1" />
        <div className="dashboard-orb-inner-2" />
        <div className="dashboard-bubble-group">
          <div className="dashboard-bubble-1" />
          <div className="dashboard-bubble-2" />
          <div className="dashboard-bubble-3" />
          <div className="dashboard-bubble-4" />
          <div className="dashboard-bubble-ring-1" />
          <div className="dashboard-bubble-ring-2" />
          <div className="dashboard-bubble-dot" />
        </div>
        <img src={`${BASE}/icons/ellipse-1162.svg`} alt="sparkle" className="dashboard-sparkle" style={{ width: 19, height: 19 }} />
      </div>
      <div className="dashboard-content">
        <div className="dashboard-header">
          <div className="dashboard-title-group">
            <h1 className="dashboard-title">Reinvent </h1>
            <span className="dashboard-subtitle">What's Next.</span>
          </div>
          <button className="dashboard-prompt-library">
            <span className="dashboard-prompt-library-text">Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" className="dashboard-prompt-library-arrow" style={{ width: 14, height: 2 }} />
          </button>
        </div>
        <div className="dashboard-cards">
          <div className="dashboard-card">
            <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="dashboard-card-icon" />
            <p className="dashboard-card-text">
              Identify the <strong>next best move</strong> for your client and account​
            </p>
          </div>
          <div className="dashboard-card">
            <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="dashboard-card-icon" />
            <p className="dashboard-card-text">
              Surface <strong>white-space and growth opportunities</strong> 
            </p>
          </div>
          <div className="dashboard-card">
            <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="dashboard-card-icon" />
            <p className="dashboard-card-text">
              Identify <strong>next-wave reinvention opportunities</strong> in client processes 
            </p>
          </div>
        </div>
        <div className="dashboard-pagination-dots">
          <div className="dashboard-dot active" />
          <div className="dashboard-dot" />
          <div className="dashboard-dot" />
        </div>
        <div className="dashboard-input-area">
          <div className="dashboard-input-placeholder">Ask anything</div>
          <div className="dashboard-input-controls">
            <div className="dashboard-input-selects">
              <div className="dashboard-select">
                <span className="dashboard-select-text">Agent</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="dashboard-select-icon" />
              </div>
              <div className="dashboard-select">
                <span className="dashboard-select-text">Auto</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="dashboard-select-icon" />
              </div>
            </div>
            <div className="dashboard-input-actions">
              <button className="dashboard-action-btn">
                <img src={`${BASE}/icons/plus.svg`} alt="plus" />
              </button>
              <button className="dashboard-action-btn">
                <img src={`${BASE}/icons/microphone-01.svg`} alt="mic" />
              </button>
              <div className="dashboard-action-divider" />
              <button className="dashboard-action-btn">
                <img src={`${BASE}/icons/arrow-3.svg`} alt="send" style={{ transform: 'rotate(-90deg)' }} />
              </button>
            </div>
          </div>
        </div>
      </div>
      <footer className="footer" style={{ position: 'absolute', bottom: 0, right: 0, left: 'auto' }}>
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
    </div>
  );
}