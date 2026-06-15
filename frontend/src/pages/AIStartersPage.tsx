import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

export default function AIStartersPage() {
  const navigate = useNavigate();
  const [agentValue, setAgentValue] = useState('Agent');
  const [autoValue, setAutoValue] = useState('Auto');
  const [inputValue, setInputValue] = useState('');
  const [activeSlide, setActiveSlide] = useState(0);

  const handlePromptLibraryClick = () => {
    // Navigate to prompt library
  };

  const handleCardClick = (index: number) => {
    setActiveSlide(index);
  };

  const handleSendMessage = () => {
    if (inputValue.trim()) {
      navigate('/chat');
    }
  };

  return (
    <div className="ai-starters-page">
      <div className="ai-starters-bg-effects">
        <div className="ai-starters-ellipse ai-starters-ellipse-1" />
        <div className="ai-starters-ellipse ai-starters-ellipse-2" />
        <div className="ai-starters-ellipse ai-starters-ellipse-3" />
        <div className="ai-starters-ellipse ai-starters-ellipse-4" />
        <div className="ai-starters-ellipse ai-starters-ellipse-5" />
        <div className="ai-starters-vector ai-starters-vector-1" />
        <div className="ai-starters-vector ai-starters-vector-2" />
        <div className="ai-starters-vector ai-starters-vector-3" />
      </div>
      <div className="ai-starters-orb-container">
        <div className="ai-starters-orb-outer" />
        <div className="ai-starters-orb-inner" />
        <div className="ai-starters-orb-ring" />
        <div className="ai-starters-orb-highlight" />
        <div className="ai-starters-bubbles">
          <div className="ai-starters-bubble ai-starters-bubble-1" />
          <div className="ai-starters-bubble ai-starters-bubble-2" />
          <div className="ai-starters-bubble ai-starters-bubble-3" />
          <div className="ai-starters-bubble ai-starters-bubble-4" />
          <div className="ai-starters-bubble ai-starters-bubble-5" />
        </div>
      </div>
      <div className="ai-starters-content">
        <div className="ai-starters-header-section">
          <div className="ai-starters-title-row">
            <span className="ai-starters-title">Reinvent</span>
            <span className="ai-starters-subtitle">What's Next.</span>
          </div>
          <button className="ai-starters-prompt-library" onClick={handlePromptLibraryClick}>
            <span>Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="" style={{ width: 14, height: 14 }} />
          </button>
        </div>
        <div className="ai-starters-cards">
          <div className={`ai-starters-card ${activeSlide === 0 ? 'active' : ''}`} onClick={() => handleCardClick(0)}>
            <div className="ai-starters-card-inner">
              <img src={`${BASE}/icons/stars-01.svg`} alt="" className="ai-starters-card-icon" />
              <p className="ai-starters-card-text">
                Identify the <strong>next best move</strong> for your client and account
              </p>
            </div>
          </div>
          <div className={`ai-starters-card ${activeSlide === 1 ? 'active' : ''}`} onClick={() => handleCardClick(1)}>
            <div className="ai-starters-card-inner">
              <img src={`${BASE}/icons/stars-01.svg`} alt="" className="ai-starters-card-icon" />
              <p className="ai-starters-card-text">
                Surface <strong>white-space and growth opportunities</strong>
              </p>
            </div>
          </div>
          <div className={`ai-starters-card ${activeSlide === 2 ? 'active' : ''}`} onClick={() => handleCardClick(2)}>
            <div className="ai-starters-card-inner">
              <img src={`${BASE}/icons/stars-01.svg`} alt="" className="ai-starters-card-icon" />
              <p className="ai-starters-card-text">
                Identify <strong>next-wave reinvention opportunities</strong> in client processes
              </p>
            </div>
          </div>
        </div>
        <div className="ai-starters-dots">
          <div className={`ai-starters-dot ${activeSlide === 0 ? 'active' : ''}`} onClick={() => setActiveSlide(0)} />
          <div className={`ai-starters-dot ${activeSlide === 1 ? 'active' : ''}`} onClick={() => setActiveSlide(1)} />
          <div className={`ai-starters-dot ${activeSlide === 2 ? 'active' : ''}`} onClick={() => setActiveSlide(2)} />
        </div>
        <div className="ai-starters-input-container">
          <div className="ai-starters-input-box">
            <input
              type="text"
              className="ai-starters-input"
              placeholder="Ask anything"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
            />
            <div className="ai-starters-input-controls">
              <div className="ai-starters-dropdowns">
                <div className="ai-starters-dropdown">
                  <span>{agentValue}</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: 18, height: 18 }} />
                </div>
                <div className="ai-starters-dropdown">
                  <span>{autoValue}</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: 18, height: 18 }} />
                </div>
              </div>
              <div className="ai-starters-input-actions">
                <button className="ai-starters-action-btn">
                  <img src={`${BASE}/icons/plus.svg`} alt="Add" style={{ width: 20, height: 20 }} />
                </button>
                <button className="ai-starters-action-btn">
                  <img src={`${BASE}/icons/microphone-01.svg`} alt="Voice" style={{ width: 20, height: 20 }} />
                </button>
                <button className="ai-starters-action-btn ai-starters-send-btn" onClick={handleSendMessage}>
                  <img src={`${BASE}/icons/arrow-3.svg`} alt="Send" style={{ width: 13, height: 13 }} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}