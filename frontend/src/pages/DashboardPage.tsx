import { useState } from 'react';
export default function DashboardPage() {
  const [activeSlide] = useState(0);
  const cards = [
    { text: 'Identify the <strong>next best move</strong> for your client and account' },
    { text: 'Surface <strong>white-space and growth opportunities</strong>' },
    { text: 'Identify <strong>next-wave reinvention opportunities</strong> in client processes' },
  ];
  return (
    <div className="dashboard-page">
      <div className="dashboard-bg">
        <div className="dashboard-bg-blob dashboard-bg-blob-1" />
        <div className="dashboard-bg-blob dashboard-bg-blob-2" />
        <div className="dashboard-bg-blob dashboard-bg-blob-3" />
        <div className="dashboard-bg-blob dashboard-bg-blob-4" />
        <div className="dashboard-bg-blob dashboard-bg-blob-5" />
      </div>
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="dashboard-hero-row" style={{position:'relative'}}>
            <span className="dashboard-title">Reinvent </span>
            <span className="dashboard-subtitle">What's Next.</span>
            <div className="dashboard-prompt-library">
              <span className="dashboard-prompt-library-text">Prompt Library</span>
              <div className="dashboard-prompt-library-arrow" />
            </div>
          </div>
        </div>
        <div className="dashboard-cards">
          {cards.map((card, idx) => (
            <div key={idx} className="dashboard-card">
              <div className="dashboard-card-border" />
              <div className="dashboard-card-content">
                <img src="/icons/stars-01.svg" alt="stars" className="dashboard-card-icon" />
                <div className="dashboard-card-text" dangerouslySetInnerHTML={{__html: card.text}} />
              </div>
            </div>
          ))}
        </div>
        <div className="dashboard-carousel-dots">
          <div className={`dashboard-carousel-dot ${activeSlide === 0 ? 'active' : ''}`} />
          <div className={`dashboard-carousel-dot ${activeSlide === 1 ? 'active' : ''}`} />
          <div className={`dashboard-carousel-dot ${activeSlide === 2 ? 'active' : ''}`} />
        </div>
        <div className="dashboard-chat-input">
          <div className="dashboard-chat-placeholder">Ask anything</div>
          <div className="dashboard-chat-controls">
            <div className="dashboard-chat-dropdowns">
              <div className="dashboard-chat-dropdown">
                <span className="dashboard-chat-dropdown-text">Agent</span>
                <img src="/icons/chevron-down.svg" alt="dropdown" className="dashboard-chat-dropdown-icon" />
              </div>
              <div className="dashboard-chat-dropdown">
                <span className="dashboard-chat-dropdown-text">Auto</span>
                <img src="/icons/chevron-down.svg" alt="dropdown" className="dashboard-chat-dropdown-icon" />
              </div>
            </div>
            <div className="dashboard-chat-actions">
              <button className="dashboard-chat-action-btn">
                <img src="/icons/plus.svg" alt="add" style={{width:'20px',height:'20px'}} />
              </button>
              <button className="dashboard-chat-action-btn">
                <img src="/icons/microphone-01.svg" alt="voice" style={{width:'20px',height:'20px'}} />
              </button>
              <div className="dashboard-chat-send-divider" />
              <button className="dashboard-chat-action-btn">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#74777A" strokeWidth="1.5">
                  <path d="M10 16V4M10 4L5 9M10 4L15 9" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}