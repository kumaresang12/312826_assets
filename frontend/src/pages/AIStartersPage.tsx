import { useState } from 'react';
export default function AIStartersPage() {
  const [activeSlide, setActiveSlide] = useState(0);
  return (
    <div className="ai-starters-page">
      <div className="ai-starters-bg">
        <div className="bg-ellipse bg-ellipse-1" />
        <div className="bg-ellipse bg-ellipse-2" />
        <div className="bg-ellipse bg-ellipse-3" />
        <div className="bg-ellipse bg-ellipse-4" />
        <div className="bg-ellipse bg-ellipse-5" />
        <div className="bg-ellipse bg-ellipse-6" />
      </div>
      <div className="hero-orb">
        <div className="orb-bg-1" />
        <div className="orb-bg-2" />
        <div className="orb-border-outer" />
        <div className="orb-inner" />
        <div className="orb-border-inner" />
        <div className="orb-decorations">
          <div className="orb-deco-1" />
          <div className="orb-deco-2" />
          <div className="orb-deco-3" />
          <div className="orb-deco-4" />
          <div className="orb-ring-1" />
          <div className="orb-ring-2" />
          <div className="orb-dot" />
        </div>
      </div>
      <div className="orb-sparkle" />
      <div className="ai-starters-content">
        <div className="hero-title">
          <span className="hero-title-main">Reinvent </span>
          <span className="hero-title-sub">What's Next.</span>
        </div>
        <a className="prompt-library-link" href="#">
          <span>Prompt Library</span>
          <img src="/icons/arrow-3-1.svg" alt="arrow" style={{ width: '14px', height: '14px' }} />
        </a>
        <div className="suggestion-cards">
          <div className="suggestion-card">
            <div className="suggestion-card-icon">
              <img src="/icons/stars-01.svg" alt="stars" style={{ width: '31px', height: '31px' }} />
            </div>
            <div className="suggestion-card-text">
              Identify the <strong>next best move</strong> for your client and account
            </div>
          </div>
          <div className="suggestion-card">
            <div className="suggestion-card-icon">
              <img src="/icons/stars-01.svg" alt="stars" style={{ width: '31px', height: '31px' }} />
            </div>
            <div className="suggestion-card-text">
              Surface <strong>white-space and growth opportunities</strong>
            </div>
          </div>
          <div className="suggestion-card">
            <div className="suggestion-card-icon">
              <img src="/icons/stars-01.svg" alt="stars" style={{ width: '31px', height: '31px' }} />
            </div>
            <div className="suggestion-card-text">
              Identify <strong>next-wave reinvention opportunities</strong> in client processes
            </div>
          </div>
        </div>
        <div className="carousel-dots">
          <div className={`carousel-dot ${activeSlide === 0 ? 'active' : ''}`} onClick={() => setActiveSlide(0)} />
          <div className={`carousel-dot ${activeSlide === 1 ? 'active' : ''}`} onClick={() => setActiveSlide(1)} />
          <div className={`carousel-dot ${activeSlide === 2 ? 'active' : ''}`} onClick={() => setActiveSlide(2)} />
        </div>
        <div className="chat-input-container">
          <span className="chat-input-placeholder">Ask anything</span>
          <div className="chat-input-dropdowns">
            <div className="chat-dropdown">
              <span>Agent</span>
              <img src="/icons/chevron-down.svg" alt="chevron" style={{ width: '18px', height: '18px' }} />
            </div>
            <div className="chat-dropdown">
              <span>Auto</span>
              <img src="/icons/chevron-down.svg" alt="chevron" style={{ width: '18px', height: '18px' }} />
            </div>
          </div>
          <div className="chat-input-actions">
            <button className="chat-action-btn">
              <img src="/icons/plus.svg" alt="plus" style={{ width: '20px', height: '20px' }} />
            </button>
            <button className="chat-action-btn">
              <img src="/icons/microphone-01.svg" alt="microphone" style={{ width: '20px', height: '20px' }} />
            </button>
            <button className="chat-action-btn">
              <img src="/icons/arrow-3.svg" alt="send" style={{ width: '20px', height: '20px' }} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}