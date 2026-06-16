import { BASE } from '../api-client';

export default function AIStartersPage() {
  return (
    <div className="ai-starters-page">
      <div className="ai-starters-bg-effects">
        <div className="ai-starters-ellipse ai-starters-ellipse-1" />
        <div className="ai-starters-ellipse ai-starters-ellipse-2" />
        <div className="ai-starters-ellipse ai-starters-ellipse-3" />
        <div className="ai-starters-ellipse ai-starters-ellipse-4" />
        <div className="ai-starters-ellipse ai-starters-ellipse-5" />
        <div className="ai-starters-ellipse ai-starters-ellipse-6" />
      </div>
      <div className="ai-starters-orb-container">
        <div className="ai-starters-orb-glow" />
        <div className="ai-starters-orb-inner-1" />
        <div className="ai-starters-orb-inner-2" />
      </div>
      <div className="ai-starters-bubbles">
        <div className="ai-starters-bubble ai-starters-bubble-1" />
        <div className="ai-starters-bubble ai-starters-bubble-2" />
        <div className="ai-starters-bubble ai-starters-bubble-3" />
        <div className="ai-starters-bubble ai-starters-bubble-4" />
        <div className="ai-starters-bubble-ring-1" />
        <div className="ai-starters-bubble-ring-2" />
        <div className="ai-starters-bubble-dot" />
      </div>
      <div className="ai-starters-content">
        <div style={{ position: 'relative', width: '100%' }}>
          <div className="ai-starters-header">
            <span className="ai-starters-title">Reinvent </span>
            <span className="ai-starters-subtitle">What's Next.</span>
          </div>
          <a href="#" className="ai-starters-prompt-link">
            <span className="ai-starters-prompt-link-text">Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="Arrow" className="ai-starters-prompt-link-arrow" />
          </a>
        </div>
        <div className="ai-starters-cards">
          <div className="ai-starters-card">
            <div className="ai-starters-card-border" />
            <img src={`${BASE}/icons/stars-01.svg`} alt="Stars" className="ai-starters-card-icon" />
            <div className="ai-starters-card-text">
              <span className="ai-starters-card-text-highlight">Identify the </span>
              <strong>next best move</strong>
              <span> for your client and account</span>
            </div>
          </div>
          <div className="ai-starters-card">
            <div className="ai-starters-card-border" />
            <img src={`${BASE}/icons/stars-01.svg`} alt="Stars" className="ai-starters-card-icon" />
            <div className="ai-starters-card-text">
              <span className="ai-starters-card-text-highlight">Surface </span>
              <strong>white-space and growth opportunities</strong>
            </div>
          </div>
          <div className="ai-starters-card">
            <div className="ai-starters-card-border" />
            <img src={`${BASE}/icons/stars-01.svg`} alt="Stars" className="ai-starters-card-icon" />
            <div className="ai-starters-card-text">
              <span className="ai-starters-card-text-highlight">Identify </span>
              <strong>next-wave reinvention opportunities</strong>
              <span> in client processes</span>
            </div>
          </div>
        </div>
        <div className="ai-starters-dots">
          <div className="ai-starters-dot active" />
          <div className="ai-starters-dot" />
          <div className="ai-starters-dot" />
        </div>
        <div className="ai-starters-input-container">
          <div className="ai-starters-input-placeholder">Ask anything</div>
          <div className="ai-starters-input-bottom">
            <div className="ai-starters-input-selects">
              <div className="ai-starters-input-select">
                <span className="ai-starters-input-select-text">Agent</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="Chevron" className="ai-starters-input-select-chevron" />
              </div>
              <div className="ai-starters-input-select">
                <span className="ai-starters-input-select-text">Auto</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="Chevron" className="ai-starters-input-select-chevron" />
              </div>
            </div>
            <div className="ai-starters-input-actions">
              <button className="ai-starters-input-action-btn">
                <img src={`${BASE}/icons/plus.svg`} alt="Plus" />
              </button>
              <button className="ai-starters-input-action-btn">
                <img src={`${BASE}/icons/microphone-01.svg`} alt="Microphone" />
              </button>
              <button className="ai-starters-input-action-btn">
                <img src={`${BASE}/icons/arrow-3.svg`} alt="Send" />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="page-footer" style={{ position: 'absolute', bottom: 0, right: 0 }}>
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
    </div>
  );
}