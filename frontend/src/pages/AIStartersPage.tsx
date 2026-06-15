import { useState } from 'react';
import { BASE } from '../api-client';

export default function AIStartersPage() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [chatInput, setChatInput] = useState('');

  const starterCards = [
    {
      text: 'Identify the <strong>next best move</strong> for your client and account​'
    },
    {
      text: 'Surface <strong>white-space and growth opportunities</strong>'
    },
    {
      text: 'Identify <strong>next-wave reinvention opportunities</strong> in client processes'
    }
  ];

  return (
    <div className="ai-starters-page">
      <div className="ai-starters-bg-effects">
        <div className="bg-ellipse bg-ellipse-1"></div>
        <div className="bg-ellipse bg-ellipse-2"></div>
        <div className="bg-ellipse bg-ellipse-3"></div>
        <div className="bg-ellipse bg-ellipse-4"></div>
        <div className="bg-ellipse bg-ellipse-5"></div>
        <div className="bg-ellipse bg-ellipse-6"></div>
      </div>
      <div className="ai-starters-orb">
        <div className="orb-outer"></div>
        <div className="orb-inner-1"></div>
        <div className="orb-inner-2"></div>
        <div className="orb-inner-3"></div>
        <div className="orb-ring"></div>
        <div className="orb-highlight"></div>
        <div className="orb-bubble-group">
          <div className="orb-bubble orb-bubble-1"></div>
          <div className="orb-bubble orb-bubble-2"></div>
          <div className="orb-bubble orb-bubble-3"></div>
          <div className="orb-bubble orb-bubble-4"></div>
          <div className="orb-bubble orb-bubble-ring-1"></div>
          <div className="orb-bubble orb-bubble-ring-2"></div>
          <div className="orb-bubble orb-bubble-dot"></div>
        </div>
      </div>
      <div className="ai-starters-content">
        <div className="ai-starters-header">
          <div className="ai-starters-title-group">
            <span className="ai-starters-title">Reinvent </span>
            <span className="ai-starters-subtitle">What's Next.</span>
          </div>
          <div className="ai-starters-prompt-library">
            <span>Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" />
          </div>
        </div>
        <div className="ai-starters-cards">
          {starterCards.map((card, index) => (
            <div key={index} className="ai-starter-card">
              <div className="ai-starter-card-border"></div>
              <div className="ai-starter-card-content">
                <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="ai-starter-card-icon" />
                <span className="ai-starter-card-text" dangerouslySetInnerHTML={{ __html: card.text }}></span>
              </div>
            </div>
          ))}
        </div>
        <div className="ai-starters-dots">
          {[0, 1, 2].map((dot) => (
            <div
              key={dot}
              className={`ai-starters-dot ${activeSlide === dot ? 'active' : ''}`}
              onClick={() => setActiveSlide(dot)}
            ></div>
          ))}
        </div>
        <div className="ai-starters-chat-input">
          <span className="ai-chat-placeholder">Ask anything</span>
          <div className="ai-chat-controls">
            <div className="ai-chat-dropdown">
              <span>Agent</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" />
            </div>
            <div className="ai-chat-dropdown">
              <span>Auto</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" />
            </div>
          </div>
          <div className="ai-chat-actions">
            <button className="ai-chat-action-btn">
              <img src={`${BASE}/icons/plus.svg`} alt="plus" />
            </button>
            <button className="ai-chat-action-btn">
              <img src={`${BASE}/icons/microphone-01.svg`} alt="microphone" />
            </button>
            <button className="ai-chat-send-btn">
              <img src={`${BASE}/icons/arrow-3.svg`} alt="send" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}