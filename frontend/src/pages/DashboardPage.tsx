import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [chatInput, setChatInput] = useState('');

  const handleCardClick = (cardType: string) => {
    navigate('/chat', { state: { prompt: cardType } });
  };

  const handleSendMessage = () => {
    if (chatInput.trim()) {
      navigate('/chat', { state: { message: chatInput } });
    }
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-bg-effects">
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-1" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-2" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-3" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-4" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-5" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-6" />
      </div>
      <div className="dashboard-hero-bg">
        <div className="dashboard-hero-ring" />
        <div className="dashboard-hero-ring-inner" />
        <div className="dashboard-hero-glow" />
        <div className="dashboard-hero-glow-outer" />
        <div className="dashboard-hero-glow-inner" />
      </div>
      <div className="dashboard-bubbles">
        <div className="dashboard-bubble dashboard-bubble-1" />
        <div className="dashboard-bubble dashboard-bubble-2" />
        <div className="dashboard-bubble dashboard-bubble-3" />
        <div className="dashboard-bubble dashboard-bubble-4" />
        <div className="dashboard-bubble dashboard-bubble-ring-1" />
        <div className="dashboard-bubble dashboard-bubble-ring-2" />
        <div className="dashboard-bubble-dot" />
      </div>
      <div className="dashboard-small-dot">
        <img src={`${BASE}/icons/ellipse-1162.svg`} alt="" style={{ width: 19, height: 19, opacity: 0.3 }} />
      </div>
      <div className="dashboard-content">
        <div className="dashboard-header">
          <div className="dashboard-title-group">
            <span className="dashboard-title">Reinvent </span>
            <span className="dashboard-subtitle">What's Next.</span>
          </div>
          <div className="dashboard-prompt-link" onClick={() => navigate('/prompts')}>
            <span className="dashboard-prompt-link-text">Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" className="dashboard-prompt-link-arrow" />
          </div>
        </div>
        <div className="dashboard-cards">
          <div className="dashboard-card" onClick={() => handleCardClick('next-best-move')}>
            <div className="dashboard-card-border" />
            <div className="dashboard-card-content">
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="dashboard-card-icon" />
              <div className="dashboard-card-text">
                <span className="dashboard-card-text-regular">Identify the </span>
                <span className="dashboard-card-text-medium">next best move</span>
                <span className="dashboard-card-text-light"> for your client and account​</span>
              </div>
            </div>
          </div>
          <div className="dashboard-card" onClick={() => handleCardClick('white-space')}>
            <div className="dashboard-card-border" />
            <div className="dashboard-card-content">
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="dashboard-card-icon" />
              <div className="dashboard-card-text">
                <span className="dashboard-card-text-regular">Surface </span>
                <span className="dashboard-card-text-medium">white-space and growth opportunities </span>
              </div>
            </div>
          </div>
          <div className="dashboard-card" onClick={() => handleCardClick('reinvention')}>
            <div className="dashboard-card-border" />
            <div className="dashboard-card-content">
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="dashboard-card-icon" />
              <div className="dashboard-card-text">
                <span className="dashboard-card-text-regular">Identify </span>
                <span className="dashboard-card-text-medium">next-wave reinvention opportunities </span>
                <span className="dashboard-card-text-regular">in client processes</span>
              </div>
            </div>
          </div>
        </div>
        <div className="dashboard-dots">
          <div className="dashboard-dot active" />
          <div className="dashboard-dot" />
          <div className="dashboard-dot" />
        </div>
        <div className="dashboard-chat-input">
          <input
            type="text"
            className="dashboard-chat-input-field"
            placeholder="Ask anything"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
          />
          <div className="dashboard-chat-controls">
            <div className="dashboard-chat-dropdowns">
              <div className="dashboard-chat-dropdown">
                <span className="dashboard-chat-dropdown-text">Agent</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="dropdown" className="dashboard-chat-dropdown-icon" />
              </div>
              <div className="dashboard-chat-dropdown">
                <span className="dashboard-chat-dropdown-text">Auto</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="dropdown" className="dashboard-chat-dropdown-icon" />
              </div>
            </div>
            <div className="dashboard-chat-actions">
              <button className="dashboard-chat-action-btn">
                <img src={`${BASE}/icons/plus.svg`} alt="add" />
              </button>
              <button className="dashboard-chat-action-btn">
                <img src={`${BASE}/icons/microphone-01.svg`} alt="microphone" />
              </button>
              <button className="dashboard-chat-action-btn send" onClick={handleSendMessage}>
                <img src={`${BASE}/icons/arrow-3.svg`} alt="send" />
              </button>
            </div>
          </div>
        </div>
      </div>
      <footer className="page-footer" style={{ position: 'absolute', bottom: 0, right: 0 }}>
        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </footer>
    </div>
  );
}