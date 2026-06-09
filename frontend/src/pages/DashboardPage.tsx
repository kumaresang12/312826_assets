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
    <div className="dashboard-container">
      <div className="dashboard-bg">
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-1" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-2" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-3" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-4" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-5" />
      </div>
      <div className="dashboard-orb-container">
        <div className="dashboard-orb dashboard-orb-glow" />
        <div className="dashboard-orb dashboard-orb-inner" />
        <div className="dashboard-orb dashboard-orb-outer" />
        <div className="dashboard-bubbles">
          <div className="dashboard-bubble" style={{ width: 99, height: 100, left: 0, top: 27, background: 'linear-gradient(157deg, #9FDCE1, #EFE3CB)', opacity: 0.3 }} />
          <div className="dashboard-bubble" style={{ width: 51, height: 52, left: 71, top: 14, background: 'linear-gradient(157deg, #9FDCE1, #EFE3CB)', opacity: 0.3 }} />
          <div className="dashboard-bubble" style={{ width: 21, height: 22, left: 118, top: 10, background: 'linear-gradient(157deg, #9FDCE1, #EFE3CB)', opacity: 0.3 }} />
          <div className="dashboard-bubble" style={{ width: 72, height: 72, left: 88, top: 0, background: 'linear-gradient(157deg, #9FDCE1, #EFE3CB)', opacity: 0.2 }} />
        </div>
      </div>
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="dashboard-hero-row">
            <div>
              <span className="dashboard-title">Reinvent </span>
              <span className="dashboard-subtitle">WHAT'S NEXT.</span>
            </div>
            <a className="dashboard-prompt-link" href="#prompt-library">
              <span>Prompt Library</span>
              <img src="/icons/arrow-3-1.svg" alt="Arrow" style={{ width: '14px', height: '14px' }} />
            </a>
          </div>
        </div>
        <div className="dashboard-cards">
          {cards.map((card, idx) => (
            <div key={idx} className="dashboard-card">
              <div className="dashboard-card-border" />
              <img src="/icons/stars-01.svg" alt="Stars" className="dashboard-card-icon" style={{ width: '31px', height: '31px' }} />
              <p className="dashboard-card-text">{card.text}</p>
            </div>
          ))}
        </div>
        <div className="dashboard-dots">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className={`dashboard-dot ${activeSlide === idx ? 'active' : ''}`} />
          ))}
        </div>
        <div className="dashboard-input-container">
          <div className="dashboard-input-placeholder">Ask anything</div>
          <div className="dashboard-input-row">
            <div className="dashboard-input-selects">
              <div className="dashboard-input-select">
                <span>Agent</span>
                <img src="/icons/chevron-down.svg" alt="Chevron" style={{ width: '18px', height: '18px' }} />
              </div>
              <div className="dashboard-input-select">
                <span>Auto</span>
                <img src="/icons/chevron-down.svg" alt="Chevron" style={{ width: '18px', height: '18px' }} />
              </div>
            </div>
            <div className="dashboard-input-actions">
              <button className="dashboard-input-action">
                <img src="/icons/plus.svg" alt="Plus" style={{ width: '20px', height: '20px' }} />
              </button>
              <button className="dashboard-input-action">
                <img src="/icons/microphone-01.svg" alt="Microphone" style={{ width: '20px', height: '20px' }} />
              </button>
              <button className="dashboard-input-action">
                <img src="/icons/arrow-3.svg" alt="Send" style={{ width: '20px', height: '20px' }} />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="dashboard-footer">
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
    </div>
  );
}