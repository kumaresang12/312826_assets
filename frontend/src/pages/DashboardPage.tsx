import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [agentType, setAgentType] = useState('Agent');
  const [autoMode, setAutoMode] = useState('Auto');
  const [askInput, setAskInput] = useState('');
  const [activeSlide, setActiveSlide] = useState(0);

  const starterCards = [
    {
      title: 'Identify the next best move for your client and account',
      boldParts: ['next best', 'move'],
    },
    {
      title: 'Surface white-space and growth opportunities',
      boldParts: ['white-space and', 'growth opportunities'],
    },
    {
      title: 'Identify next-wave reinvention opportunities in client processes',
      boldParts: ['next-wave', 'reinvention opportunities'],
    },
  ];

  const handlePromptLibraryClick = () => {
    // Navigate to prompt library or open modal
  };

  const handleStarterCardClick = (index: number) => {
    // Handle starter card click - could populate the ask input
    setActiveSlide(index);
  };

  const handleAskSubmit = () => {
    if (askInput.trim()) {
      navigate('/chats');
    }
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-background">
        <div className="dashboard-ellipse dashboard-ellipse-1" />
        <div className="dashboard-ellipse dashboard-ellipse-2" />
        <div className="dashboard-ellipse dashboard-ellipse-3" />
        <div className="dashboard-ellipse dashboard-ellipse-4" />
        <div className="dashboard-ellipse dashboard-ellipse-5" />
        <div className="dashboard-vector dashboard-vector-1" />
        <div className="dashboard-vector dashboard-vector-2" />
        <div className="dashboard-vector dashboard-vector-3" />
        <div className="dashboard-bubble-group">
          <div className="dashboard-bubble dashboard-bubble-1" />
          <div className="dashboard-bubble dashboard-bubble-2" />
          <div className="dashboard-bubble dashboard-bubble-3" />
          <div className="dashboard-bubble dashboard-bubble-4" />
          <div className="dashboard-bubble-ring dashboard-bubble-ring-1" />
          <div className="dashboard-bubble-ring dashboard-bubble-ring-2" />
          <div className="dashboard-bubble-dot" />
        </div>
      </div>
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="dashboard-hero-header">
            <h1 className="dashboard-hero-title">
              <span className="dashboard-title-gradient">Reinvent </span>
            </h1>
            <span className="dashboard-hero-subtitle">WHAT'S NEXT.</span>
          </div>
          <button className="dashboard-prompt-library-btn" onClick={handlePromptLibraryClick}>
            <span className="dashboard-prompt-library-text">Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="Arrow" style={{ width: 14, height: 2 }} />
          </button>
        </div>
        <div className="dashboard-starter-cards">
          {starterCards.map((card, index) => (
            <button
              key={index}
              className="dashboard-starter-card"
              onClick={() => handleStarterCardClick(index)}
            >
              <div className="dashboard-starter-card-inner">
                <div className="dashboard-starter-card-icon">
                  <img src={`${BASE}/icons/stars-01.svg`} alt="Stars" style={{ width: 31, height: 31 }} />
                </div>
                <p className="dashboard-starter-card-text">
                  {index === 0 && (
                    <>Identify the <strong>next best</strong> <strong>move</strong> for your client and account</>
                  )}
                  {index === 1 && (
                    <>Surface <strong>white-space and growth opportunities</strong></>
                  )}
                  {index === 2 && (
                    <>Identify <strong>next-wave reinvention opportunities</strong> in client processes</>
                  )}
                </p>
              </div>
              <div className="dashboard-starter-card-border" />
            </button>
          ))}
        </div>
        <div className="dashboard-carousel-dots">
          <span className={`dashboard-dot ${activeSlide === 0 ? 'active' : ''}`} onClick={() => setActiveSlide(0)} />
          <span className={`dashboard-dot ${activeSlide === 1 ? 'active' : ''}`} onClick={() => setActiveSlide(1)} />
          <span className={`dashboard-dot ${activeSlide === 2 ? 'active' : ''}`} onClick={() => setActiveSlide(2)} />
        </div>
        <div className="dashboard-ask-container">
          <div className="dashboard-ask-input-wrapper">
            <input
              type="text"
              className="dashboard-ask-input"
              placeholder="Ask anything"
              value={askInput}
              onChange={(e) => setAskInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAskSubmit()}
            />
            <div className="dashboard-ask-controls">
              <div className="dashboard-ask-dropdowns">
                <div className="dashboard-ask-dropdown">
                  <span className="dashboard-ask-dropdown-text">{agentType}</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="Chevron" style={{ width: 18, height: 18 }} />
                </div>
                <div className="dashboard-ask-dropdown">
                  <span className="dashboard-ask-dropdown-text">{autoMode}</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="Chevron" style={{ width: 18, height: 18 }} />
                </div>
              </div>
              <div className="dashboard-ask-actions">
                <button className="dashboard-ask-action-btn">
                  <img src={`${BASE}/icons/plus.svg`} alt="Plus" style={{ width: 20, height: 20 }} />
                </button>
                <button className="dashboard-ask-action-btn">
                  <img src={`${BASE}/icons/microphone-01.svg`} alt="Microphone" style={{ width: 20, height: 20 }} />
                </button>
                <button className="dashboard-ask-action-btn dashboard-ask-submit" onClick={handleAskSubmit}>
                  <img src={`${BASE}/icons/arrow-3.svg`} alt="Submit" style={{ width: 13, height: 13 }} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <footer className="dashboard-footer">
        <span className="dashboard-footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
    </div>
  );
}