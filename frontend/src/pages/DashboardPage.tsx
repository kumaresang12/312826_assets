import { useState } from 'react';
export default function DashboardPage() {
  const [activeSlide] = useState(0);
  const cards = [
    {
      text: <>Identify the <strong>next best move</strong> for your client and account</>,
    },
    {
      text: <>Surface <strong>white-space and growth opportunities</strong></>,
    },
    {
      text: <>Identify <strong>next-wave reinvention opportunities</strong> in client processes</>,
    },
  ];
  return (
    <div className="dashboard-page">
      <div className="dashboard-bg">
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-1" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-2" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-3" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-4" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-5" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-6" />
      </div>
      <div className="dashboard-orb-container">
        <div className="dashboard-orb-outer" />
        <div className="dashboard-orb-inner" />
        <div className="dashboard-orb-glow" />
        <div className="dashboard-orb-highlight" />
        <div className="dashboard-orb-border" />
      </div>
      <div className="dashboard-bubbles">
        <div className="dashboard-bubble dashboard-bubble-1" />
        <div className="dashboard-bubble dashboard-bubble-2" />
        <div className="dashboard-bubble dashboard-bubble-3" />
        <div className="dashboard-bubble dashboard-bubble-4" />
      </div>
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="dashboard-hero-title">
            <span className="dashboard-hero-reinvent">Reinvent </span>
            <span className="dashboard-hero-subtitle">What's Next.</span>
          </div>
          <div className="dashboard-prompt-link">
            <span className="dashboard-prompt-link-text">Prompt Library</span>
            <img src={`${import.meta.env.BASE_URL}icons/arrow-3-1.svg`} alt="arrow" className="dashboard-prompt-link-arrow" />
          </div>
        </div>
        <div className="dashboard-cards">
          {cards.map((card, index) => (
            <div key={index} className="dashboard-card">
              <div className="dashboard-card-border" />
              <div className="dashboard-card-content">
                <img src={`${import.meta.env.BASE_URL}icons/stars-01.svg`} alt="stars" className="dashboard-card-icon" />
                <div className="dashboard-card-text">{card.text}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="dashboard-dots">
          {[0, 1, 2].map((dot) => (
            <div key={dot} className={`dashboard-dot ${activeSlide === dot ? 'active' : ''}`} />
          ))}
        </div>
        <div className="dashboard-input-container">
          <div className="dashboard-input-placeholder">Ask anything</div>
          <div className="dashboard-input-controls">
            <div className="dashboard-input-dropdowns">
              <button className="dashboard-dropdown">
                <span className="dashboard-dropdown-text">Agent</span>
                <img src={`${import.meta.env.BASE_URL}icons/chevron-down.svg`} alt="dropdown" className="dashboard-dropdown-icon" />
              </button>
              <button className="dashboard-dropdown">
                <span className="dashboard-dropdown-text">Auto</span>
                <img src={`${import.meta.env.BASE_URL}icons/chevron-down.svg`} alt="dropdown" className="dashboard-dropdown-icon" />
              </button>
            </div>
            <div className="dashboard-input-actions">
              <button className="dashboard-input-btn">
                <img src={`${import.meta.env.BASE_URL}icons/plus.svg`} alt="plus" />
              </button>
              <button className="dashboard-input-btn">
                <img src={`${import.meta.env.BASE_URL}icons/microphone-01.svg`} alt="microphone" />
              </button>
              <button className="dashboard-input-send">
                <img src={`${import.meta.env.BASE_URL}icons/arrow-3.svg`} alt="send" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}