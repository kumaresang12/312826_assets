import { useState } from 'react';
import { BASE } from '../api-client';

export default function DashboardPage() {
  const [agentType, setAgentType] = useState('Agent');
  const [autoMode, setAutoMode] = useState('Auto');
  const [inputValue, setInputValue] = useState('');
  const [activeSlide, setActiveSlide] = useState(0);

  const starterCards = [
    {
      title: 'Identify the next best move for your client and account',
      titleParts: [
        { text: 'Identify the ', weight: 400 },
        { text: 'next best ', weight: 500 },
        { text: 'move', weight: 300 },
        { text: ' for your client and account', weight: 400 },
      ],
    },
    {
      title: 'Surface white-space and growth opportunities',
      titleParts: [
        { text: 'Surface ', weight: 400 },
        { text: 'white-space and growth opportunities', weight: 500 },
      ],
    },
    {
      title: 'Identify next-wave reinvention opportunities in client processes',
      titleParts: [
        { text: 'Identify ', weight: 400 },
        { text: 'next-wave reinvention opportunities', weight: 500 },
        { text: ' in client processes', weight: 400 },
      ],
    },
  ];

  const handleSubmit = () => {
    if (inputValue.trim()) {
      console.log('Submitting:', inputValue);
    }
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-bg-effects">
        <div className="dashboard-ellipse dashboard-ellipse-1" />
        <div className="dashboard-ellipse dashboard-ellipse-2" />
        <div className="dashboard-ellipse dashboard-ellipse-3" />
        <div className="dashboard-ellipse dashboard-ellipse-4" />
        <div className="dashboard-ellipse dashboard-ellipse-5" />
        <div className="dashboard-gradient-1" />
        <div className="dashboard-gradient-2" />
        <div className="dashboard-gradient-3" />
        <div className="dashboard-gradient-4" />
      </div>
      <div className="dashboard-orb-container">
        <div className="dashboard-orb">
          <div className="dashboard-orb-inner" />
          <div className="dashboard-orb-ring" />
          <div className="dashboard-orb-ring-thin" />
        </div>
        <div className="dashboard-orb-bubbles">
          <div className="dashboard-bubble dashboard-bubble-1" />
          <div className="dashboard-bubble dashboard-bubble-2" />
          <div className="dashboard-bubble dashboard-bubble-3" />
          <div className="dashboard-bubble dashboard-bubble-4" />
          <div className="dashboard-bubble dashboard-bubble-5" />
        </div>
      </div>
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="dashboard-title-row">
            <h1 className="dashboard-title">Reinvent</h1>
            <span className="dashboard-subtitle">WHAT'S NEXT.</span>
          </div>
          <a href="#" className="dashboard-prompt-link">
            <span>Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" className="dashboard-prompt-arrow" />
          </a>
        </div>
        <div className="dashboard-cards">
          {starterCards.map((card, idx) => (
            <div key={idx} className="dashboard-card">
              <div className="dashboard-card-inner">
                <div className="dashboard-card-icon">
                  <img src={`${BASE}/icons/stars-01.svg`} alt="stars" style={{ width: 26, height: 26 }} />
                </div>
                <p className="dashboard-card-text">
                  {card.titleParts.map((part, pIdx) => (
                    <span key={pIdx} style={{ fontWeight: part.weight }}>{part.text}</span>
                  ))}
                </p>
              </div>
            </div>
          ))}
        </div>
        <div className="dashboard-dots">
          {[0, 1, 2].map((idx) => (
            <button
              key={idx}
              className={`dashboard-dot ${activeSlide === idx ? 'active' : ''}`}
              onClick={() => setActiveSlide(idx)}
            />
          ))}
        </div>
        <div className="dashboard-input-container">
          <div className="dashboard-input-wrapper">
            <input
              type="text"
              className="dashboard-input"
              placeholder="Ask anything"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            />
            <div className="dashboard-input-controls">
              <div className="dashboard-dropdowns">
                <div className="dashboard-dropdown">
                  <span>{agentType}</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 18, height: 18 }} />
                </div>
                <div className="dashboard-dropdown">
                  <span>{autoMode}</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 18, height: 18 }} />
                </div>
              </div>
              <div className="dashboard-input-actions">
                <button className="dashboard-action-btn">
                  <img src={`${BASE}/icons/plus.svg`} alt="plus" style={{ width: 20, height: 20 }} />
                </button>
                <button className="dashboard-action-btn">
                  <img src={`${BASE}/icons/microphone-01.svg`} alt="mic" style={{ width: 20, height: 20 }} />
                </button>
                <button className="dashboard-action-btn dashboard-submit-btn" onClick={handleSubmit}>
                  <img src={`${BASE}/icons/arrow-3.svg`} alt="send" style={{ width: 13, height: 13 }} />
                </button>
              </div>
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