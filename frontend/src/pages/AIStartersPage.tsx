import { useState } from 'react';
export default function AIStartersPage() {
  const [agentDropdownOpen, setAgentDropdownOpen] = useState(false);
  const [autoDropdownOpen, setAutoDropdownOpen] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const cards = [
    { text: 'Identify the <strong>next best move</strong> for your client and account' },
    { text: 'Surface <strong>white-space and growth opportunities</strong>' },
    { text: 'Identify <strong>next-wave reinvention opportunities</strong> in client processes' },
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
          <div className="ai-starters-orb-ellipse ai-starters-orb-1" />
          <div className="ai-starters-orb-ellipse ai-starters-orb-2" />
          <div className="ai-starters-orb-ellipse ai-starters-orb-3" />
          <div className="ai-starters-orb-ellipse ai-starters-orb-4" />
          <div className="ai-starters-orb-ellipse ai-starters-orb-ring-1" style={{background:'transparent'}} />
          <div className="ai-starters-orb-ellipse ai-starters-orb-ring-2" style={{background:'transparent'}} />
          <div className="ai-starters-orb-ellipse ai-starters-orb-dot" />
        </div>
      </div>
      <div className="ai-starters-content">
        <div className="ai-starters-hero">
          <h1 className="ai-starters-title">Reinvent </h1>
          <div className="ai-starters-subtitle-row">
            <span className="ai-starters-subtitle">What's Next.</span>
            <div className="ai-starters-prompt-library">
              <span className="ai-starters-prompt-library-text">Prompt Library</span>
              <img src={`${import.meta.env.BASE_URL}/icons/arrow-3-1.svg`} alt="arrow" className="ai-starters-prompt-library-arrow" style={{width:'14px',height:'2px'}} />
            </div>
          </div>
        </div>
        <div className="ai-starters-cards">
          {cards.map((card, idx) => (
            <div key={idx} className="ai-starters-card">
              <div className="ai-starters-card-border" />
              <img src={`${import.meta.env.BASE_URL}/icons/stars-01.svg`} alt="stars" className="ai-starters-card-icon" />
              <p className="ai-starters-card-text" dangerouslySetInnerHTML={{__html: card.text}} />
            </div>
          ))}
        </div>
        <div className="ai-starters-dots">
          {[0,1,2].map(i => (
            <div key={i} className={`ai-starters-dot ${activeSlide === i ? 'active' : ''}`} onClick={() => setActiveSlide(i)} />
          ))}
        </div>
        <div className="ai-starters-chat-input">
          <div className="ai-starters-chat-placeholder">Ask anything</div>
          <div className="ai-starters-chat-bottom">
            <div className="ai-starters-chat-dropdowns">
              <div className="ai-starters-chat-dropdown" onClick={() => setAgentDropdownOpen(!agentDropdownOpen)}>
                <span className="ai-starters-chat-dropdown-text">Agent</span>
                <img src={`${import.meta.env.BASE_URL}/icons/chevron-down.svg`} alt="chevron" className="ai-starters-chat-dropdown-icon" />
              </div>
              <div className="ai-starters-chat-dropdown" onClick={() => setAutoDropdownOpen(!autoDropdownOpen)}>
                <span className="ai-starters-chat-dropdown-text">Auto</span>
                <img src={`${import.meta.env.BASE_URL}/icons/chevron-down.svg`} alt="chevron" className="ai-starters-chat-dropdown-icon" />
              </div>
            </div>
            <div className="ai-starters-chat-actions">
              <div className="ai-starters-chat-action">
                <img src={`${import.meta.env.BASE_URL}/icons/plus.svg`} alt="plus" />
              </div>
              <div className="ai-starters-chat-action">
                <img src={`${import.meta.env.BASE_URL}/icons/microphone-01.svg`} alt="microphone" />
              </div>
              <div className="ai-starters-chat-action ai-starters-chat-action-send">
                <img src={`${import.meta.env.BASE_URL}/icons/arrow-3.svg`} alt="send" style={{width:'13px',height:'13px',transform:'rotate(-90deg)'}} />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="page-footer-fixed">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
    </div>
  );
}