import { useState } from 'react';
import { BASE } from '../api-client';

export default function AIStartersPage() {
  const [activeCard] = useState(0);
  const [agentOpen, setAgentOpen] = useState(false);
  const [modeOpen, setModeOpen] = useState(false);
  const [selectedAgent] = useState('Agent');
  const [selectedMode] = useState('Auto');
  const [inputValue, setInputValue] = useState('');

  const cards = [
    {
      text: 'Identify the <strong>next best move</strong> for your client and account',
    },
    {
      text: 'Surface <strong>white-space and growth opportunities</strong>',
    },
    {
      text: 'Identify <strong>next-wave reinvention opportunities</strong> in client processes',
    },
  ];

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
      <div className="ai-starters-orb">
        <div className="ai-starters-orb-inner">
          <div className="ai-starters-orb-gradient" />
          <div className="ai-starters-orb-white" />
          <div className="ai-starters-orb-ring" />
          <div className="ai-starters-orb-ring-thin" />
          <div className="ai-starters-orb-inner-white" />
        </div>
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
      <div className="ai-starters-small-dot" />
      <div className="ai-starters-content">
        <div className="ai-starters-header">
          <div className="ai-starters-title-group">
            <span className="ai-starters-title">Reinvent </span>
            <span className="ai-starters-subtitle">What's Next.</span>
          </div>
          <button className="ai-starters-prompt-library">
            <span className="ai-starters-prompt-library-text">Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="Arrow" className="ai-starters-prompt-library-arrow" />
          </button>
        </div>
        <div className="ai-starters-cards">
          {cards.map((card, index) => (
            <div key={index} className="ai-starters-card">
              <div className="ai-starters-card-border" />
              <div className="ai-starters-card-content">
                <img src={`${BASE}/icons/stars-01.svg`} alt="Stars" className="ai-starters-card-icon" />
                <p className="ai-starters-card-text" dangerouslySetInnerHTML={{ __html: card.text }} />
              </div>
            </div>
          ))}
        </div>
        <div className="ai-starters-dots">
          <div className={`ai-starters-dot${activeCard === 0 ? ' active' : ''}`} />
          <div className={`ai-starters-dot${activeCard === 1 ? ' active' : ''}`} />
          <div className={`ai-starters-dot${activeCard === 2 ? ' active' : ''}`} />
        </div>
        <div className="ai-starters-chat-input">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Ask anything"
            style={{
              width: '100%',
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: '14px',
              fontFamily: 'Inter',
              color: '#1D163D',
              marginBottom: '22px',
            }}
          />
          <div className="ai-starters-chat-input-bottom">
            <div className="ai-starters-chat-selectors">
              <button
                className="ai-starters-chat-selector"
                onClick={() => setAgentOpen(!agentOpen)}
              >
                <span className="ai-starters-chat-selector-text">{selectedAgent}</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="Chevron" className="ai-starters-chat-selector-chevron" />
              </button>
              <button
                className="ai-starters-chat-selector"
                onClick={() => setModeOpen(!modeOpen)}
              >
                <span className="ai-starters-chat-selector-text">{selectedMode}</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="Chevron" className="ai-starters-chat-selector-chevron" />
              </button>
            </div>
            <div className="ai-starters-chat-actions">
              <button className="ai-starters-chat-action">
                <img src={`${BASE}/icons/plus.svg`} alt="Plus" />
              </button>
              <button className="ai-starters-chat-action" style={{ marginLeft: 8 }}>
                <img src={`${BASE}/icons/microphone-01.svg`} alt="Microphone" />
              </button>
              <div className="ai-starters-chat-action-divider" />
              <button className="ai-starters-chat-action">
                <img src={`${BASE}/icons/arrow-3.svg`} alt="Send" style={{ transform: 'rotate(-90deg)' }} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}