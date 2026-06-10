import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { create_chat } from '../api-client';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [inputValue, setInputValue] = useState('');
  const handleSendMessage = async () => {
    if (!inputValue.trim()) return;
    try {
      const chat = await create_chat({ title: 'New Chat', initial_message: inputValue });
      navigate(`/chat/${chat.id}`);
    } catch (e) {
      console.error(e);
    }
  };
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
        <div className="dashboard-orb-ring" />
      </div>
      <div className="dashboard-content">
        <div className="dashboard-hero" style={{ position: 'relative', width: '1020px' }}>
          <div className="dashboard-title">
            <span className="dashboard-title-reinvent">Reinvent </span>
            <span className="dashboard-title-whats">What's Next.</span>
          </div>
          <div className="dashboard-prompt-library">
            <span className="dashboard-prompt-library-text">Prompt Library</span>
            <img src="/icons/arrow-3-1.svg" alt="arrow" style={{ width: 14, height: 14 }} />
          </div>
        </div>
        <div className="dashboard-cards">
          <div className="dashboard-card">
            <div className="dashboard-card-border" />
            <div className="dashboard-card-content">
              <img src="/icons/stars-01.svg" alt="stars" className="dashboard-card-icon" />
              <div className="dashboard-card-text">
                Identify the <strong>next best move</strong> for your client and account
              </div>
            </div>
          </div>
          <div className="dashboard-card">
            <div className="dashboard-card-border" />
            <div className="dashboard-card-content">
              <img src="/icons/stars-01.svg" alt="stars" className="dashboard-card-icon" />
              <div className="dashboard-card-text">
                Surface <strong>white-space and growth opportunities</strong>
              </div>
            </div>
          </div>
          <div className="dashboard-card">
            <div className="dashboard-card-border" />
            <div className="dashboard-card-content">
              <img src="/icons/stars-01.svg" alt="stars" className="dashboard-card-icon" />
              <div className="dashboard-card-text">
                Identify <strong>next-wave reinvention opportunities</strong> in client processes
              </div>
            </div>
          </div>
        </div>
        <div className="dashboard-dots">
          <div className="dashboard-dot active" />
          <div className="dashboard-dot" />
          <div className="dashboard-dot" />
        </div>
        <div className="dashboard-input-container">
          <input
            type="text"
            className="dashboard-input-placeholder"
            placeholder="Ask anything"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
            style={{ border: 'none', outline: 'none', background: 'transparent', width: '100%', fontSize: '14px', fontFamily: 'Inter', letterSpacing: '-0.28px' }}
          />
          <div className="dashboard-input-row">
            <div className="dashboard-input-dropdowns">
              <div className="dashboard-dropdown">
                <span className="dashboard-dropdown-text">Agent</span>
                <img src="/icons/chevron-down.svg" alt="chevron" className="dashboard-dropdown-icon" />
              </div>
              <div className="dashboard-dropdown">
                <span className="dashboard-dropdown-text">Auto</span>
                <img src="/icons/chevron-down.svg" alt="chevron" className="dashboard-dropdown-icon" />
              </div>
            </div>
            <div className="dashboard-input-actions">
              <button className="dashboard-input-btn">
                <img src="/icons/plus.svg" alt="plus" />
              </button>
              <button className="dashboard-input-btn">
                <img src="/icons/microphone-01.svg" alt="microphone" />
              </button>
              <button className="dashboard-input-btn" onClick={handleSendMessage}>
                <img src="/icons/arrow-3.svg" alt="send" />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="dashboard-footer">
        <span className="dashboard-footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
    </div>
  );
}