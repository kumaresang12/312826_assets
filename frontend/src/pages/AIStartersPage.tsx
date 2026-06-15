import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

export default function AIStartersPage() {
  const navigate = useNavigate();
  const [activeSlide, setActiveSlide] = useState(0);
  const [agentValue, setAgentValue] = useState('Agent');
  const [autoValue, setAutoValue] = useState('Auto');
  const [inputValue, setInputValue] = useState('');

  const starterCards = [
    {
      title: 'Identify the next best move for your client and account',
      highlightStart: 13,
      highlightEnd: 28
    },
    {
      title: 'Surface white-space and growth opportunities',
      highlightStart: 8,
      highlightEnd: 46
    },
    {
      title: 'Identify next-wave reinvention opportunities in client processes',
      highlightStart: 9,
      highlightEnd: 45
    }
  ];

  return (
    <div className="ai-starters-page">
      <div className="ai-starters-bg-effects">
        <div className="ai-bg-ellipse ai-bg-ellipse-1" />
        <div className="ai-bg-ellipse ai-bg-ellipse-2" />
        <div className="ai-bg-ellipse ai-bg-ellipse-3" />
        <div className="ai-bg-ellipse ai-bg-ellipse-4" />
        <div className="ai-bg-ellipse ai-bg-ellipse-5" />
        <div className="ai-bg-vector ai-bg-vector-1" />
        <div className="ai-bg-vector ai-bg-vector-2" />
        <div className="ai-bg-vector ai-bg-vector-3" />
      </div>
      <div className="ai-starters-orb-container">
        <div className="ai-orb-outer" />
        <div className="ai-orb-inner" />
        <div className="ai-orb-glow" />
        <div className="ai-orb-ring" />
        <div className="ai-orb-ring-thin" />
        <div className="ai-orb-dot" />
        <div className="ai-orb-bubbles">
          <div className="ai-bubble ai-bubble-1" />
          <div className="ai-bubble ai-bubble-2" />
          <div className="ai-bubble ai-bubble-3" />
          <div className="ai-bubble ai-bubble-4" />
          <div className="ai-bubble ai-bubble-5" />
        </div>
      </div>
      <div className="ai-starters-content">
        <div className="ai-starters-hero">
          <div className="ai-starters-title-row">
            <span className="ai-starters-title">Reinvent </span>
            <span className="ai-starters-subtitle">What's Next.</span>
          </div>
          <div className="ai-starters-prompt-link" onClick={() => navigate('/prompt-library')}>
            <span className="ai-starters-prompt-text">Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" style={{ width: 14, height: 2 }} />
          </div>
        </div>
        <div className="ai-starters-cards">
          {starterCards.map((card, idx) => (
            <div key={idx} className="ai-starter-card">
              <div className="ai-starter-card-inner">
                <div className="ai-starter-card-icon">
                  <img src={`${BASE}/icons/stars-01.svg`} alt="stars" style={{ width: 31, height: 31 }} />
                </div>
                <div className="ai-starter-card-text">
                  {card.title.substring(0, card.highlightStart)}
                  <span className="ai-starter-highlight">{card.title.substring(card.highlightStart, card.highlightEnd)}</span>
                  {card.title.substring(card.highlightEnd)}
                </div>
              </div>
              <div className="ai-starter-card-border" />
            </div>
          ))}
        </div>
        <div className="ai-starters-dots">
          {[0, 1, 2].map(i => (
            <div
              key={i}
              className={`ai-starters-dot ${activeSlide === i ? 'active' : ''}`}
              onClick={() => setActiveSlide(i)}
            />
          ))}
        </div>
        <div className="ai-starters-input-container">
          <div className="ai-starters-input-box">
            <input
              type="text"
              className="ai-starters-input"
              placeholder="Ask anything"
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
            />
            <div className="ai-starters-input-controls">
              <div className="ai-starters-dropdowns">
                <div className="ai-starters-dropdown">
                  <span className="ai-starters-dropdown-text">{agentValue}</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 18, height: 18 }} />
                </div>
                <div className="ai-starters-dropdown">
                  <span className="ai-starters-dropdown-text">{autoValue}</span>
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
                <button className="ai-starters-action-btn ai-starters-send-btn">
                  <img src={`${BASE}/icons/arrow-3.svg`} alt="send" style={{ width: 13, height: 13, transform: 'rotate(-90deg)' }} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}