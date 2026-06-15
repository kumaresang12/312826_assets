import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [chatInput, setChatInput] = useState('');
  const [agentDropdownOpen, setAgentDropdownOpen] = useState(false);
  const [autoDropdownOpen, setAutoDropdownOpen] = useState(false);

  const handleChatSubmit = () => {
    if (chatInput.trim()) {
      navigate('/chat');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleChatSubmit();
    }
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-bg-effects">
        <div className="bg-ellipse bg-ellipse-1" />
        <div className="bg-ellipse bg-ellipse-2" />
        <div className="bg-ellipse bg-ellipse-3" />
        <div className="bg-ellipse bg-ellipse-4" />
        <div className="bg-ellipse bg-ellipse-5" />
        <div className="bg-ellipse bg-ellipse-6" />
      </div>
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="hero-title-row">
            <span className="hero-title">Reinvent </span>
            <span className="hero-subtitle">What's Next.</span>
          </div>
          <div className="prompt-library-link" onClick={() => {}}>
            <span className="prompt-library-text">Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" className="prompt-library-arrow" />
          </div>
        </div>
        <div className="prompt-cards-container">
          <div className="prompt-card" onClick={() => navigate('/chat')}>
            <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="prompt-card-icon" />
            <span className="prompt-card-text">
              Identify the <strong>next best move</strong> for your client and account​
            </span>
          </div>
          <div className="prompt-card" onClick={() => navigate('/chat')}>
            <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="prompt-card-icon" />
            <span className="prompt-card-text">
              Surface <strong>white-space and growth opportunities</strong>
            </span>
          </div>
          <div className="prompt-card" onClick={() => navigate('/chat')}>
            <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="prompt-card-icon" />
            <span className="prompt-card-text">
              Identify <strong>next-wave reinvention opportunities</strong> in client processes
            </span>
          </div>
        </div>
        <div className="carousel-dots">
          <div className="carousel-dot active" />
          <div className="carousel-dot" />
          <div className="carousel-dot" />
        </div>
        <div className="chat-input-container">
          <input
            type="text"
            className="chat-input-field"
            placeholder="Ask anything"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <div className="chat-input-footer">
            <div className="chat-input-dropdowns">
              <button className="chat-dropdown" onClick={() => setAgentDropdownOpen(!agentDropdownOpen)}>
                <span className="chat-dropdown-text">Agent</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="chat-dropdown-icon" />
              </button>
              <button className="chat-dropdown" onClick={() => setAutoDropdownOpen(!autoDropdownOpen)}>
                <span className="chat-dropdown-text">Auto</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="chat-dropdown-icon" />
              </button>
            </div>
            <div className="chat-input-actions">
              <button className="chat-action-btn" onClick={() => {}}>
                <img src={`${BASE}/icons/plus.svg`} alt="plus" className="chat-action-icon" />
              </button>
              <button className="chat-action-btn" onClick={() => {}}>
                <img src={`${BASE}/icons/microphone-01.svg`} alt="microphone" className="chat-action-icon" />
              </button>
              <button className="chat-action-btn" onClick={handleChatSubmit}>
                <img src={`${BASE}/icons/arrow-3.svg`} alt="send" className="chat-action-icon" style={{ transform: 'rotate(-90deg)' }} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}