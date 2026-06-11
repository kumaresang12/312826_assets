import { useState } from 'react';
import { BASE } from '../api-client';
export default function AIStartersPage() {
  const [inputValue, setInputValue] = useState('');
  return (
    <div className="ai-starters-page">
      <div className="ai-starters-bg">
        <div className="ai-starters-bg-ellipse ai-starters-bg-ellipse-1" />
        <div className="ai-starters-bg-ellipse ai-starters-bg-ellipse-2" />
        <div className="ai-starters-bg-ellipse ai-starters-bg-ellipse-3" />
        <div className="ai-starters-bg-ellipse ai-starters-bg-ellipse-4" />
        <div className="ai-starters-bg-ellipse ai-starters-bg-ellipse-5" />
        <div className="ai-starters-bg-ellipse ai-starters-bg-ellipse-6" />
      </div>
      <div className="ai-starters-orb-container">
        <div className="ai-starters-orb ai-starters-orb-outer" />
        <div className="ai-starters-orb ai-starters-orb-inner-1" />
        <div className="ai-starters-orb ai-starters-orb-inner-2" />
        <div className="ai-starters-orb ai-starters-orb-inner-3" />
      </div>
      <div className="ai-starters-bubbles">
        <div className="ai-starters-bubble ai-starters-bubble-1" />
        <div className="ai-starters-bubble ai-starters-bubble-2" />
        <div className="ai-starters-bubble ai-starters-bubble-3" />
        <div className="ai-starters-bubble ai-starters-bubble-4" />
      </div>
      <div className="ai-starters-content">
        <div className="ai-starters-hero">
          <div className="ai-starters-title-row">
            <span className="ai-starters-title">Reinvent </span>
            <span className="ai-starters-subtitle">What's Next.</span>
          </div>
          <a className="ai-starters-prompt-link" href="#">
            <span className="ai-starters-prompt-link-text">Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" style={{ width: 14, height: 2 }} />
          </a>
        </div>
        <div className="ai-starters-cards">
          <div className="ai-starters-card">
            <div className="ai-starters-card-icon">
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" style={{ width: 31, height: 31 }} />
            </div>
            <div className="ai-starters-card-text">
              <span className="ai-starters-card-text-normal">Identify the </span>
              <span className="ai-starters-card-text-bold">next best move</span>
              <span className="ai-starters-card-text-normal"> for your client and account</span>
            </div>
          </div>
          <div className="ai-starters-card">
            <div className="ai-starters-card-icon">
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" style={{ width: 31, height: 31 }} />
            </div>
            <div className="ai-starters-card-text">
              <span className="ai-starters-card-text-normal">Surface </span>
              <span className="ai-starters-card-text-bold">white-space and growth opportunities</span>
            </div>
          </div>
          <div className="ai-starters-card">
            <div className="ai-starters-card-icon">
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" style={{ width: 31, height: 31 }} />
            </div>
            <div className="ai-starters-card-text">
              <span className="ai-starters-card-text-normal">Identify </span>
              <span className="ai-starters-card-text-bold">next-wave reinvention opportunities</span>
              <span className="ai-starters-card-text-normal"> in client processes</span>
            </div>
          </div>
        </div>
        <div className="ai-starters-dots">
          <div className="ai-starters-dot ai-starters-dot-active" />
          <div className="ai-starters-dot ai-starters-dot-inactive" />
          <div className="ai-starters-dot ai-starters-dot-inactive" />
        </div>
        <div className="ai-starters-input-container">
          <input
            type="text"
            className="ai-starters-input-field"
            placeholder="Ask anything"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
          />
          <div className="ai-starters-input-bottom">
            <div className="ai-starters-input-selects">
              <div className="ai-starters-select">
                <span className="ai-starters-select-text">Agent</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 18, height: 18 }} />
              </div>
              <div className="ai-starters-select">
                <span className="ai-starters-select-text">Auto</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 18, height: 18 }} />
              </div>
            </div>
            <div className="ai-starters-input-actions">
              <button className="ai-starters-action-btn">
                <img src={`${BASE}/icons/plus.svg`} alt="plus" style={{ width: 20, height: 20 }} />
              </button>
              <button className="ai-starters-action-btn">
                <img src={`${BASE}/icons/microphone-01.svg`} alt="microphone" style={{ width: 20, height: 20 }} />
              </button>
              <button className="ai-starters-action-btn">
                <img src={`${BASE}/icons/arrow-3.svg`} alt="send" style={{ width: 13, height: 13 }} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}