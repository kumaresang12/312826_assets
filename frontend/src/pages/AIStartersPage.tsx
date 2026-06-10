import React, { useState } from 'react';
export default function AIStartersPage() {
  const [inputValue, setInputValue] = useState('');
  const [selectedAgent, setSelectedAgent] = useState('Agent');
  const [selectedMode, setSelectedMode] = useState('Auto');
  return (
    <div className="ai-starters-page">
      <div className="ai-starters-bg">
        <div className="ai-starters-bg-ellipse ai-starters-bg-ellipse-1"></div>
        <div className="ai-starters-bg-ellipse ai-starters-bg-ellipse-2"></div>
        <div className="ai-starters-bg-ellipse ai-starters-bg-ellipse-3"></div>
        <div className="ai-starters-bg-ellipse ai-starters-bg-ellipse-4"></div>
        <div className="ai-starters-bg-ellipse ai-starters-bg-ellipse-5"></div>
        <div className="ai-starters-bg-ellipse ai-starters-bg-ellipse-6"></div>
      </div>
      <div className="ai-starters-orb-container">
        <div className="ai-starters-orb-outer"></div>
        <div className="ai-starters-orb-gradient"></div>
        <div className="ai-starters-orb-glow"></div>
        <div className="ai-starters-orb-inner"></div>
      </div>
      <div className="ai-starters-bubbles">
        <div className="ai-starters-bubble ai-starters-bubble-1"></div>
        <div className="ai-starters-bubble ai-starters-bubble-2"></div>
        <div className="ai-starters-bubble ai-starters-bubble-3"></div>
        <div className="ai-starters-bubble ai-starters-bubble-4"></div>
      </div>
      <div className="ai-starters-content">
        <div className="ai-starters-heading">
          <span className="ai-starters-title">Reinvent </span>
          <span className="ai-starters-subtitle">What's Next.</span>
        </div>
        <button className="ai-starters-prompt-library">
          <span className="ai-starters-prompt-library-text">Prompt Library</span>
          <img src={`${import.meta.env.BASE_URL}/icons/arrow-3-1.svg`} alt="arrow" className="ai-starters-prompt-library-arrow" />
        </button>
        <div className="ai-starters-cards">
          <div className="ai-starters-card">
            <div className="ai-starters-card-border"></div>
            <img src={`${import.meta.env.BASE_URL}/icons/stars-01.svg`} alt="stars" className="ai-starters-card-icon" />
            <div className="ai-starters-card-text">
              Identify the <strong>next best move</strong> for your client and account
            </div>
          </div>
          <div className="ai-starters-card">
            <div className="ai-starters-card-border"></div>
            <img src={`${import.meta.env.BASE_URL}/icons/stars-01.svg`} alt="stars" className="ai-starters-card-icon" />
            <div className="ai-starters-card-text">
              Surface <strong>white-space and growth opportunities</strong>
            </div>
          </div>
          <div className="ai-starters-card">
            <div className="ai-starters-card-border"></div>
            <img src={`${import.meta.env.BASE_URL}/icons/stars-01.svg`} alt="stars" className="ai-starters-card-icon" />
            <div className="ai-starters-card-text">
              Identify <strong>next-wave reinvention opportunities</strong> in client processes
            </div>
          </div>
        </div>
        <div className="ai-starters-dots">
          <div className="ai-starters-dot active"></div>
          <div className="ai-starters-dot"></div>
          <div className="ai-starters-dot"></div>
        </div>
        <div className="ai-starters-input-container">
          <input
            type="text"
            className="ai-starters-input"
            placeholder="Ask anything"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
          />
          <div className="ai-starters-input-bottom">
            <div className="ai-starters-dropdowns">
              <button className="ai-starters-dropdown">
                <span className="ai-starters-dropdown-text">{selectedAgent}</span>
                <img src={`${import.meta.env.BASE_URL}/icons/chevron-down.svg`} alt="chevron" className="ai-starters-dropdown-icon" />
              </button>
              <button className="ai-starters-dropdown">
                <span className="ai-starters-dropdown-text">{selectedMode}</span>
                <img src={`${import.meta.env.BASE_URL}/icons/chevron-down.svg`} alt="chevron" className="ai-starters-dropdown-icon" />
              </button>
            </div>
            <div className="ai-starters-input-actions">
              <button className="ai-starters-input-btn">
                <img src={`${import.meta.env.BASE_URL}/icons/plus.svg`} alt="plus" />
              </button>
              <button className="ai-starters-input-btn">
                <img src={`${import.meta.env.BASE_URL}/icons/microphone-01.svg`} alt="microphone" />
              </button>
              <button className="ai-starters-input-btn">
                <img src={`${import.meta.env.BASE_URL}/icons/arrow-3.svg`} alt="send" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}