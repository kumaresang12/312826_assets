import { useState } from 'react';

export default function DashboardPage() {
  const [activeSlide] = useState(0);

  const cards = [
    {
      text: (
        <>
          Identify the <strong>next best move</strong> for your client and account
        </>
      )
    },
    {
      text: (
        <>
          Surface <strong>white-space and growth opportunities</strong>
        </>
      )
    },
    {
      text: (
        <>
          Identify <strong>next-wave reinvention opportunities</strong> in client processes
        </>
      )
    }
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
      <div className="dashboard-content">
        <div className="dashboard-hero" style={{ position: 'relative', width: '100%' }}>
          <span className="dashboard-title">Reinvent </span>
          <span className="dashboard-subtitle">What's Next.</span>
          <a href="#" className="dashboard-prompt-link">
            <span>Prompt Library</span>
            <span className="dashboard-prompt-link-arrow" />
          </a>
        </div>
        <div className="dashboard-cards">
          {cards.map((card, idx) => (
            <div key={idx} className="dashboard-card">
              <div className="dashboard-card-border" />
              <img src="/icons/stars-01.svg" alt="stars" className="dashboard-card-icon" style={{ width: '31px', height: '31px' }} />
              <p className="dashboard-card-text">{card.text}</p>
            </div>
          ))}
        </div>
        <div className="dashboard-carousel-dots">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className={`dashboard-carousel-dot ${idx === activeSlide ? 'active' : ''}`} />
          ))}
        </div>
        <div className="dashboard-chat-input">
          <div className="dashboard-chat-placeholder">Ask anything</div>
          <div className="dashboard-chat-controls">
            <div className="dashboard-chat-dropdowns">
              <div className="dashboard-chat-dropdown">
                <span>Agent</span>
                <img src="/icons/chevron-down.svg" alt="chevron" style={{ width: '18px', height: '18px' }} />
              </div>
              <div className="dashboard-chat-dropdown">
                <span>Auto</span>
                <img src="/icons/chevron-down.svg" alt="chevron" style={{ width: '18px', height: '18px' }} />
              </div>
            </div>
            <div className="dashboard-chat-actions">
              <button className="dashboard-chat-action-btn" title="Add">
                <img src="/icons/plus.svg" alt="plus" style={{ width: '20px', height: '20px' }} />
              </button>
              <button className="dashboard-chat-action-btn" title="Voice">
                <img src="/icons/microphone-01.svg" alt="microphone" style={{ width: '20px', height: '20px' }} />
              </button>
              <button className="dashboard-chat-send-btn" title="Send" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}