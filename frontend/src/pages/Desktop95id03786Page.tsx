import { useState } from 'react';
import { BASE } from '../api-client';
export default function Desktop95id03786Page() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [agentDropdown, setAgentDropdown] = useState('Agent');
  const [modeDropdown, setModeDropdown] = useState('Auto');
  const promptCards = [
    { text: <>Identify the <strong>next best move</strong> for your client and account</> },
    { text: <>Surface <strong>white-space and growth opportunities</strong></> },
    { text: <>Identify <strong>next-wave reinvention opportunities</strong> in client processes</> }
  ];
  return (
    <div className="dashboard-page">
      <div className="dashboard-bg">
        <div className="bg-ellipse bg-ellipse-1"></div>
        <div className="bg-ellipse bg-ellipse-2"></div>
        <div className="bg-ellipse bg-ellipse-3"></div>
        <div className="bg-ellipse bg-ellipse-4"></div>
        <div className="bg-ellipse bg-ellipse-5"></div>
        <div className="bg-ellipse bg-ellipse-6"></div>
        <div className="bg-vector-1"></div>
        <div className="bg-vector-2"></div>
        <div className="bg-vector-3"></div>
        <div className="bg-vector-4"></div>
        <div className="hero-orb">
          <div className="hero-orb-outer"></div>
          <div className="hero-orb-inner-1"></div>
          <div className="hero-orb-inner-2"></div>
          <div className="hero-orb-inner-3"></div>
          <div className="hero-orb-border"></div>
        </div>
        <div className="hero-bubbles">
          <div className="hero-bubble hero-bubble-1"></div>
          <div className="hero-bubble hero-bubble-2"></div>
          <div className="hero-bubble hero-bubble-3"></div>
          <div className="hero-bubble hero-bubble-4"></div>
          <div className="hero-bubble hero-bubble-ring-1"></div>
          <div className="hero-bubble hero-bubble-ring-2"></div>
          <div className="hero-bubble hero-bubble-dot"></div>
        </div>
        <div className="hero-sparkle"></div>
      </div>
      <div className="dashboard-content">
        <div className="hero-section">
          <div className="hero-header">
            <h1 className="hero-title">Reinvent </h1>
            <span className="hero-subtitle">What's Next.</span>
            <div className="hero-header-right">
              <span>Prompt Library</span>
              <img src={`${BASE}/icons/arrow-3-1.svg`} alt="Arrow" />
            </div>
          </div>
          <div className="prompt-cards">
            {promptCards.map((card, idx) => (
              <div key={idx} className="prompt-card">
                <img src={`${BASE}/icons/stars-01.svg`} alt="Stars" className="prompt-card-icon" />
                <p className="prompt-card-text">{card.text}</p>
              </div>
            ))}
          </div>
          <div className="carousel-dots">
            {[0, 1, 2].map(idx => (
              <div key={idx} className={`carousel-dot ${activeSlide === idx ? 'active' : ''}`} onClick={() => setActiveSlide(idx)}></div>
            ))}
          </div>
          <div className="chat-input-container">
            <div className="chat-input-box">
              <span className="chat-input-placeholder">Ask anything</span>
              <div className="chat-input-bottom">
                <div className="chat-dropdowns">
                  <button className="chat-dropdown" onClick={() => {}}>
                    <span>{agentDropdown}</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="Dropdown" />
                  </button>
                  <button className="chat-dropdown" onClick={() => {}}>
                    <span>{modeDropdown}</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="Dropdown" />
                  </button>
                </div>
                <div className="chat-actions">
                  <button className="chat-action-btn" onClick={() => {}}>
                    <img src={`${BASE}/icons/plus.svg`} alt="Add" />
                  </button>
                  <button className="chat-action-btn" onClick={() => {}}>
                    <img src={`${BASE}/icons/microphone-01.svg`} alt="Microphone" />
                  </button>
                  <button className="chat-action-btn" onClick={() => {}}>
                    <img src={`${BASE}/icons/arrow-3.svg`} alt="Send" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}