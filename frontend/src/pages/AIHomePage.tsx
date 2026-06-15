import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

export default function AIHomePage() {
  const navigate = useNavigate();
  const [agentValue, setAgentValue] = useState('Agent');
  const [autoValue, setAutoValue] = useState('Auto');
  const [inputValue, setInputValue] = useState('');
  const [activeSlide, setActiveSlide] = useState(0);

  const quickActions = [
    {
      id: 1,
      title: 'Identify the',
      highlight: 'next best',
      subtitle: 'move for your client',
      subtitle2: 'and account'
    },
    {
      id: 2,
      title: 'Surface',
      highlight: 'white-space and',
      subtitle: 'growth opportunities'
    },
    {
      id: 3,
      title: 'Identify',
      highlight: 'next-wave',
      subtitle: 'reinvention opportunities',
      subtitle2: 'in client processes'
    }
  ];

  const handlePromptLibrary = () => {
    console.log('Navigate to prompt library');
  };

  const handleQuickAction = (actionId: number) => {
    console.log('Quick action clicked:', actionId);
  };

  const handleSubmit = () => {
    if (inputValue.trim()) {
      console.log('Submit:', inputValue);
    }
  };

  return (
    <div className="ai-home-page">
      <div className="ai-home-background">
        <div className="ai-bg-ellipse ai-bg-ellipse-1" />
        <div className="ai-bg-ellipse ai-bg-ellipse-2" />
        <div className="ai-bg-ellipse ai-bg-ellipse-3" />
        <div className="ai-bg-ellipse ai-bg-ellipse-4" />
        <div className="ai-bg-ellipse ai-bg-ellipse-5" />
        <div className="ai-bg-vector ai-bg-vector-1" />
        <div className="ai-bg-vector ai-bg-vector-2" />
        <div className="ai-bg-vector ai-bg-vector-3" />
      </div>
      <div className="ai-home-orb-container">
        <div className="ai-home-orb">
          <div className="ai-orb-inner" />
          <div className="ai-orb-ring" />
          <div className="ai-orb-ring-thin" />
        </div>
        <div className="ai-orb-bubbles">
          <div className="ai-bubble ai-bubble-1" />
          <div className="ai-bubble ai-bubble-2" />
          <div className="ai-bubble ai-bubble-3" />
          <div className="ai-bubble ai-bubble-4" />
          <div className="ai-bubble ai-bubble-5" />
        </div>
      </div>
      <div className="ai-home-content">
        <div className="ai-home-hero">
          <div className="ai-hero-title-row">
            <h1 className="ai-hero-title">Reinvent</h1>
            <span className="ai-hero-subtitle">What's Next.</span>
          </div>
          <button className="ai-prompt-library-btn" onClick={handlePromptLibrary}>
            <span>Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" style={{ width: 14, height: 2 }} />
          </button>
        </div>
        <div className="ai-quick-actions">
          {quickActions.map((action, index) => (
            <button
              key={action.id}
              className="ai-quick-action-card"
              onClick={() => handleQuickAction(action.id)}
            >
              <div className="ai-quick-action-icon">
                <img src={`${BASE}/icons/stars-01.svg`} alt="stars" style={{ width: 31, height: 31 }} />
              </div>
              <div className="ai-quick-action-text">
                <span className="ai-action-title">{action.title}</span>
                {' '}
                <span className="ai-action-highlight">{action.highlight}</span>
                {' '}
                <span className="ai-action-subtitle">{action.subtitle}</span>
                {action.subtitle2 && (
                  <>
                    {' '}
                    <span className="ai-action-subtitle">{action.subtitle2}</span>
                  </>
                )}
              </div>
            </button>
          ))}
        </div>
        <div className="ai-carousel-dots">
          {[0, 1, 2].map((i) => (
            <button
              key={i}
              className={`ai-dot ${activeSlide === i ? 'active' : ''}`}
              onClick={() => setActiveSlide(i)}
            />
          ))}
        </div>
        <div className="ai-chat-input-container">
          <div className="ai-chat-input-box">
            <input
              type="text"
              className="ai-chat-input"
              placeholder="Ask anything"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            />
            <div className="ai-chat-input-controls">
              <div className="ai-chat-dropdowns">
                <div className="ai-dropdown">
                  <span className="ai-dropdown-value">{agentValue}</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 18, height: 18 }} />
                </div>
                <div className="ai-dropdown">
                  <span className="ai-dropdown-value">{autoValue}</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 18, height: 18 }} />
                </div>
              </div>
              <div className="ai-chat-actions">
                <button className="ai-action-btn">
                  <img src={`${BASE}/icons/plus.svg`} alt="plus" style={{ width: 20, height: 20 }} />
                </button>
                <button className="ai-action-btn">
                  <img src={`${BASE}/icons/microphone-01.svg`} alt="microphone" style={{ width: 20, height: 20 }} />
                </button>
                <button className="ai-action-btn ai-submit-btn" onClick={handleSubmit}>
                  <img src={`${BASE}/icons/arrow-3.svg`} alt="send" style={{ width: 13, height: 13, transform: 'rotate(-90deg)' }} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="ai-home-footer">
        <span className="ai-footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
    </div>
  );
}