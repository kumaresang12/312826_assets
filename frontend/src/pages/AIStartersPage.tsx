import { useState } from 'react';
import { BASE } from '../api-client';

export default function AIStartersPage() {
  const [agentDropdownOpen, setAgentDropdownOpen] = useState(false);
  const [modeDropdownOpen, setModeDropdownOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');

  const cards = [
    {
      id: 1,
      text: (
        <>
          Identify the <strong>next best move</strong> for your client and account​
        </>
      ),
    },
    {
      id: 2,
      text: (
        <>
          Surface <strong>white-space and growth opportunities</strong>
        </>
      ),
    },
    {
      id: 3,
      text: (
        <>
          Identify <strong>next-wave reinvention opportunities</strong> in client processes
        </>
      ),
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
        <div className="ai-starters-bg-ellipse ai-starters-bg-ellipse-small" />
      </div>
      <div className="ai-starters-orb">
        <div className="ai-starters-orb-inner">
          <div className="ai-starters-orb-glow" />
          <div className="ai-starters-orb-white" />
          <div className="ai-starters-orb-border-outer" />
          <div className="ai-starters-orb-white-inner" />
          <div className="ai-starters-orb-border-inner" />
          <div style={{ position: 'absolute', top: 160, right: -132, width: 19, height: 19, background: 'rgba(253, 254, 253, 0.3)', borderRadius: '50%', mixBlendMode: 'overlay' }}>
            <img src={`${BASE}/icons/ellipse-1162.svg`} alt="" style={{ width: 19, height: 19, opacity: 0.3 }} />
          </div>
          <div className="ai-starters-orb-dots" style={{ top: 105, right: -48, position: 'absolute' }}>
            <div style={{ position: 'relative', width: 160, height: 127 }}>
              <div style={{ position: 'absolute', left: 0, top: 27, width: 99, height: 100, background: 'linear-gradient(157deg, #9FDCE1, #EFE3CB)', borderRadius: '50%', filter: 'blur(37px)', opacity: 0.3 }} />
              <img src={`${BASE}/icons/ellipse-1164.svg`} alt="" style={{ position: 'absolute', left: 71, top: 14, width: 51, height: 52, opacity: 0.3, filter: 'blur(37px)' }} />
              <img src={`${BASE}/icons/ellipse-1165.svg`} alt="" style={{ position: 'absolute', left: 118, top: 10, width: 21, height: 22, opacity: 0.3, filter: 'blur(37px)' }} />
              <div style={{ position: 'absolute', left: 88, top: 0, width: 72, height: 72, background: 'linear-gradient(157deg, #9FDCE1, #EFE3CB)', borderRadius: '50%', filter: 'blur(37px)', opacity: 0.2 }} />
              <div style={{ position: 'absolute', left: 13, top: 41, width: 70, height: 71, borderRadius: '50%', border: '8px solid rgba(253, 254, 253, 1)', filter: 'blur(4px)', mixBlendMode: 'overlay' }} />
              <img src={`${BASE}/icons/ellipse-1161.svg`} alt="" style={{ position: 'absolute', left: 88, top: 24, width: 26, height: 26, filter: 'blur(3px)', mixBlendMode: 'overlay' }} />
              <img src={`${BASE}/icons/ellipse-1163.svg`} alt="" style={{ position: 'absolute', left: 124, top: 14, width: 8, height: 8, filter: 'blur(3px)', mixBlendMode: 'overlay' }} />
            </div>
          </div>
        </div>
      </div>
      <div className="ai-starters-content">
        <div className="ai-starters-title-section" style={{ position: 'relative', width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 20 }}>
            <span className="ai-starters-title">Reinvent </span>
            <span className="ai-starters-subtitle">What's Next.</span>
          </div>
          <div className="ai-starters-prompt-library" style={{ position: 'absolute', right: 0, top: 0 }} onClick={() => {}}>
            <span className="ai-starters-prompt-library-text">Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="Arrow" className="ai-starters-prompt-library-arrow" style={{ width: 14, height: 2 }} />
          </div>
        </div>
        <div className="ai-starters-cards">
          {cards.map((card) => (
            <div key={card.id} className="ai-starters-card" onClick={() => {}}>
              <div className="ai-starters-card-border" />
              <div className="ai-starters-card-content">
                <img src={`${BASE}/icons/stars-01.svg`} alt="Stars" className="ai-starters-card-icon" />
                <p className="ai-starters-card-text">{card.text}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="ai-starters-carousel-dots">
          <div className="ai-starters-carousel-dot active" />
          <div className="ai-starters-carousel-dot" />
          <div className="ai-starters-carousel-dot" />
        </div>
        <div className="ai-starters-chat-input">
          <div className="ai-starters-chat-placeholder">Ask anything</div>
          <div className="ai-starters-chat-controls">
            <div className="ai-starters-chat-dropdowns">
              <div className="ai-starters-chat-dropdown" onClick={() => setAgentDropdownOpen(!agentDropdownOpen)}>
                <span className="ai-starters-chat-dropdown-text">Agent</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="Chevron" className="ai-starters-chat-dropdown-icon" />
              </div>
              <div className="ai-starters-chat-dropdown" onClick={() => setModeDropdownOpen(!modeDropdownOpen)}>
                <span className="ai-starters-chat-dropdown-text">Auto</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="Chevron" className="ai-starters-chat-dropdown-icon" />
              </div>
            </div>
            <div className="ai-starters-chat-actions">
              <button className="ai-starters-chat-action-btn" onClick={() => {}}>
                <img src={`${BASE}/icons/plus.svg`} alt="Plus" />
              </button>
              <button className="ai-starters-chat-action-btn" onClick={() => {}}>
                <img src={`${BASE}/icons/microphone-01.svg`} alt="Microphone" />
              </button>
              <button className="ai-starters-chat-action-btn" onClick={() => {}}>
                <img src={`${BASE}/icons/arrow-3.svg`} alt="Send" style={{ width: 13, height: 13 }} />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="ai-starters-footer">
        <span className="ai-starters-footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
    </div>
  );
}