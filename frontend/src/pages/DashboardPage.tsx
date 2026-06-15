import { useState } from 'react';
import { BASE } from '../api-client';
export default function DashboardPage() {
  const [activeCard, setActiveCard] = useState(0);
  const cards = [
    { text: 'Identify the ', bold: 'next best move', text2: ' for your client and account' },
    { text: 'Surface ', bold: 'white-space and growth opportunities', text2: '' },
    { text: 'Identify ', bold: 'next-wave reinvention opportunities', text2: ' in client processes' }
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
      </div>
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="dashboard-hero-row">
            <h1 className="dashboard-title">Reinvent </h1>
            <span className="dashboard-subtitle">What's Next.</span>
          </div>
          <div style={{ display: 'flex', width: '100%', justifyContent: 'flex-end', marginTop: '-13px' }}>
            <div className="dashboard-prompt-library">
              <span className="dashboard-prompt-library-text">Prompt Library</span>
              <svg width="14" height="2" viewBox="0 0 14 2" fill="none">
                <line x1="0" y1="1" x2="14" y2="1" stroke="#46AFB8" strokeWidth="2"/>
              </svg>
            </div>
          </div>
        </div>
        <div className="dashboard-cards">
          {cards.map((card, idx) => (
            <div key={idx} className="dashboard-card" onClick={() => setActiveCard(idx)}>
              <div className="dashboard-card-content">
                <img src={`${BASE}/icons/stars-01.svg`} alt="stars" style={{ width: '31px', height: '31px' }} />
                <span className="dashboard-card-text">
                  {card.text}
                  <span className="dashboard-card-text-bold">{card.bold}</span>
                  {card.text2}
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="dashboard-carousel-dots">
          {cards.map((_, idx) => (
            <div
              key={idx}
              className={`dashboard-carousel-dot ${idx === activeCard ? 'active' : ''}`}
              onClick={() => setActiveCard(idx)}
            ></div>
          ))}
        </div>
        <div className="dashboard-chat-input">
          <span className="dashboard-chat-placeholder">Ask anything</span>
          <div className="dashboard-chat-bottom">
            <div className="dashboard-chat-dropdowns">
              <div className="dashboard-chat-dropdown">
                <span className="dashboard-chat-dropdown-text">Agent</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: '18px', height: '18px' }} />
              </div>
              <div className="dashboard-chat-dropdown">
                <span className="dashboard-chat-dropdown-text">Auto</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: '18px', height: '18px' }} />
              </div>
            </div>
            <div className="dashboard-chat-actions">
              <button className="dashboard-chat-action-btn">
                <img src={`${BASE}/icons/plus.svg`} alt="plus" style={{ width: '20px', height: '20px' }} />
              </button>
              <button className="dashboard-chat-action-btn">
                <img src={`${BASE}/icons/microphone-01.svg`} alt="mic" style={{ width: '20px', height: '20px' }} />
              </button>
              <button className="dashboard-chat-action-btn">
                <div className="dashboard-chat-send-arrow"></div>
              </button>
            </div>
          </div>
        </div>
      </div>
      <footer className="footer" style={{ position: 'absolute', bottom: 0, right: 0, left: 'auto' }}>
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
    </div>
  );
}