import { useState } from 'react';
export default function DashboardPage() {
  const [activeSlide] = useState(0);
  const aiStarters = [
    { id: 1, text: 'Identify the <strong>next best move</strong> for your client and account' },
    { id: 2, text: 'Surface <strong>white-space and growth opportunities</strong>' },
    { id: 3, text: 'Identify <strong>next-wave reinvention opportunities</strong> in client processes' }
  ];
  return (
    <div className="dashboard-container">
      <div className="dashboard-bg">
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-1" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-2" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-3" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-4" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-5" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-6" />
      </div>
      <div className="decorative-orbs">
        <div className="decorative-orb decorative-orb-1" />
        <div className="decorative-orb decorative-orb-2" />
        <div className="decorative-orb decorative-orb-3" />
        <div className="decorative-orb decorative-orb-4" />
        <div className="decorative-orb decorative-orb-ring-1" />
        <div className="decorative-orb decorative-orb-ring-2" />
        <div className="decorative-orb decorative-orb-dot" />
      </div>
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="dashboard-hero-header">
            <div className="dashboard-hero-left">
              <span className="dashboard-title">Reinvent </span>
              <span className="dashboard-subtitle">What's Next.</span>
            </div>
            <a className="prompt-library-link" href="#prompt-library">
              <span>Prompt Library</span>
              <img src="/icons/arrow-3-1.svg" alt="arrow" style={{ width: '14px', height: '14px' }} />
            </a>
          </div>
          <div className="ai-starters-grid">
            {aiStarters.map(starter => (
              <div key={starter.id} className="ai-starter-card">
                <img src="/icons/stars-01.svg" alt="stars" className="ai-starter-icon" />
                <p className="ai-starter-text" dangerouslySetInnerHTML={{ __html: starter.text }} />
              </div>
            ))}
          </div>
          <div className="dashboard-pagination">
            {[0, 1, 2].map(i => (
              <div key={i} className={`pagination-dot${activeSlide === i ? ' active' : ''}`} />
            ))}
          </div>
        </div>
        <div className="chat-input-container">
          <div className="chat-input-top">
            <span className="chat-input-placeholder">Ask anything</span>
          </div>
          <div className="chat-input-bottom">
            <div className="chat-dropdowns">
              <button className="chat-dropdown">
                <span>Agent</span>
                <img src="/icons/chevron-down.svg" alt="chevron" />
              </button>
              <button className="chat-dropdown">
                <span>Auto</span>
                <img src="/icons/chevron-down.svg" alt="chevron" />
              </button>
            </div>
            <div className="chat-actions">
              <button className="chat-action-btn">
                <img src="/icons/plus.svg" alt="plus" />
              </button>
              <button className="chat-action-btn">
                <img src="/icons/microphone-01.svg" alt="microphone" />
              </button>
              <button className="chat-action-btn">
                <img src="/icons/arrow-3.svg" alt="send" style={{ transform: 'rotate(-90deg)' }} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}