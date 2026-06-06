import { useState } from 'react';
export default function DashboardPage() {
  const [activeSlide, setActiveSlide] = useState(0);
  const cards = [
    { text: 'Identify the <strong>next best move</strong> for your client and account' },
    { text: 'Surface <strong>white-space and growth opportunities</strong>' },
    { text: 'Identify <strong>next-wave reinvention opportunities</strong> in client processes' },
  ];
  return (
    <div className="dashboard-page">
      <div className="dashboard-bg">
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-1"></div>
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-2"></div>
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-3"></div>
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-4"></div>
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-5"></div>
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-6"></div>
        <div className="dashboard-bg-vector dashboard-bg-vector-1"></div>
      </div>
      <div className="dashboard-bubbles">
        <div className="dashboard-bubble dashboard-bubble-1"></div>
        <div className="dashboard-bubble dashboard-bubble-2"></div>
        <div className="dashboard-bubble dashboard-bubble-3"></div>
        <div className="dashboard-bubble dashboard-bubble-4"></div>
        <div className="dashboard-bubble-ring-1"></div>
        <div className="dashboard-bubble-ring-2"></div>
        <div className="dashboard-bubble-dot"></div>
      </div>
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="dashboard-title-row">
            <span className="dashboard-title">Reinvent </span>
            <span className="dashboard-subtitle">What's Next.</span>
          </div>
          <div className="dashboard-prompt-library">
            <span className="dashboard-prompt-library-text">Prompt Library</span>
            <svg width="14" height="2" viewBox="0 0 14 2" fill="none">
              <line x1="0" y1="1" x2="14" y2="1" stroke="#46AFB8" strokeWidth="2"/>
            </svg>
          </div>
        </div>
        <div className="dashboard-cards">
          {cards.map((card, idx) => (
            <div key={idx} className="dashboard-card">
              <div className="dashboard-card-border"></div>
              <div className="dashboard-card-icon">
                <svg viewBox="0 0 26 26">
                  <path d="M13 2L15.5 9.5L23 12L15.5 14.5L13 22L10.5 14.5L3 12L10.5 9.5L13 2Z" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M20 3L21 6L24 7L21 8L20 11L19 8L16 7L19 6L20 3Z" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <div className="dashboard-card-text" dangerouslySetInnerHTML={{ __html: card.text }}></div>
            </div>
          ))}
        </div>
        <div className="dashboard-dots">
          {[0, 1, 2].map(idx => (
            <div
              key={idx}
              className={`dashboard-dot ${activeSlide === idx ? 'active' : ''}`}
              onClick={() => setActiveSlide(idx)}
            ></div>
          ))}
        </div>
        <div className="dashboard-chat-input">
          <span className="dashboard-chat-placeholder">Ask anything</span>
          <div className="dashboard-chat-controls">
            <div className="dashboard-chat-dropdowns">
              <div className="dashboard-chat-dropdown">
                <span className="dashboard-chat-dropdown-text">Agent</span>
                <div className="dashboard-chat-dropdown-icon">
                  <svg viewBox="0 0 9 4">
                    <path d="M1 1L4.5 3.5L8 1" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
              </div>
              <div className="dashboard-chat-dropdown">
                <span className="dashboard-chat-dropdown-text">Auto</span>
                <div className="dashboard-chat-dropdown-icon">
                  <svg viewBox="0 0 9 4">
                    <path d="M1 1L4.5 3.5L8 1" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
              </div>
            </div>
            <div className="dashboard-chat-actions">
              <button className="dashboard-chat-action">
                <svg viewBox="0 0 12 12">
                  <path d="M6 1V11M1 6H11" strokeLinecap="round"/>
                </svg>
              </button>
              <button className="dashboard-chat-action dashboard-chat-action-mic">
                <svg viewBox="0 0 12 17">
                  <rect x="3" y="1" width="6" height="10" rx="3"/>
                  <path d="M1 8C1 11 3.5 13 6 13C8.5 13 11 11 11 8"/>
                  <path d="M6 13V16"/>
                </svg>
              </button>
              <button className="dashboard-chat-action dashboard-chat-action-send">
                <svg viewBox="0 0 13 13">
                  <path d="M6.5 1V12M1 6L6.5 1L12 6" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}