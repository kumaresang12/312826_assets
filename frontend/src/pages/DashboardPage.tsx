import React from 'react';
import { BASE } from '../api-client';
export default function DashboardPage() {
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
      <div className="dashboard-orb-container">
        <div className="dashboard-orb-highlight" />
        <div className="dashboard-orb-glow" />
        <div className="dashboard-orb-inner" />
      </div>
      <div className="dashboard-bubbles">
        <div className="dashboard-bubble dashboard-bubble-1" />
        <div className="dashboard-bubble dashboard-bubble-2" />
        <div className="dashboard-bubble dashboard-bubble-3" />
        <div className="dashboard-bubble dashboard-bubble-4" />
        <div className="dashboard-bubble dashboard-bubble-ring-1" />
        <div className="dashboard-bubble dashboard-bubble-ring-2" />
        <div className="dashboard-bubble dashboard-bubble-dot" />
      </div>
      <div className="dashboard-sparkle" />
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="dashboard-hero-title-row">
            <span className="dashboard-hero-title">Reinvent </span>
            <span className="dashboard-hero-subtitle">What's Next.</span>
          </div>
          <div className="dashboard-prompt-library">
            <span className="dashboard-prompt-library-text">Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="Arrow" style={{ width: 14, height: 2 }} />
          </div>
        </div>
        <div className="dashboard-cards">
          <div className="dashboard-card">
            <div className="dashboard-card-border" />
            <div className="dashboard-card-icon">
              <img src={`${BASE}/icons/stars-01.svg`} alt="Stars" style={{ width: 31, height: 31 }} />
            </div>
            <div className="dashboard-card-text">
              Identify the <strong>next best move</strong> for your client and account
            </div>
          </div>
          <div className="dashboard-card">
            <div className="dashboard-card-border" />
            <div className="dashboard-card-icon">
              <img src={`${BASE}/icons/stars-01.svg`} alt="Stars" style={{ width: 31, height: 31 }} />
            </div>
            <div className="dashboard-card-text">
              Surface <strong>white-space and growth opportunities</strong>
            </div>
          </div>
          <div className="dashboard-card">
            <div className="dashboard-card-border" />
            <div className="dashboard-card-icon">
              <img src={`${BASE}/icons/stars-01.svg`} alt="Stars" style={{ width: 31, height: 31 }} />
            </div>
            <div className="dashboard-card-text">
              Identify <strong>next-wave reinvention opportunities</strong> in client processes
            </div>
          </div>
        </div>
        <div className="dashboard-dots">
          <div className="dashboard-dot dashboard-dot-active" />
          <div className="dashboard-dot dashboard-dot-inactive" />
          <div className="dashboard-dot dashboard-dot-inactive" />
        </div>
        <div className="dashboard-input-container">
          <span className="dashboard-input-placeholder">Ask anything</span>
          <div className="dashboard-input-controls">
            <div className="dashboard-input-dropdowns">
              <div className="dashboard-input-dropdown">
                <span className="dashboard-input-dropdown-text">Agent</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="Chevron" style={{ width: 18, height: 18 }} />
              </div>
              <div className="dashboard-input-dropdown">
                <span className="dashboard-input-dropdown-text">Auto</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="Chevron" style={{ width: 18, height: 18 }} />
              </div>
            </div>
            <div className="dashboard-input-actions">
              <button className="dashboard-input-action-btn">
                <img src={`${BASE}/icons/plus.svg`} alt="Plus" style={{ width: 20, height: 20 }} />
              </button>
              <button className="dashboard-input-action-btn">
                <img src={`${BASE}/icons/microphone-01.svg`} alt="Microphone" style={{ width: 20, height: 20 }} />
              </button>
              <button className="dashboard-input-action-btn">
                <img src={`${BASE}/icons/arrow-3.svg`} alt="Send" style={{ width: 13, height: 13 }} />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="dashboard-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
    </div>
  );
}