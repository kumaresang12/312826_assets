import { useState } from 'react';
import { BASE } from '../api-client';
export default function DashboardPage() {
  const [chatInput, setChatInput] = useState('');
  const [agentDropdownOpen, setAgentDropdownOpen] = useState(false);
  const [autoDropdownOpen, setAutoDropdownOpen] = useState(false);
  const handleSubmit = () => {
    if (chatInput.trim()) {
      console.log('Submitting:', chatInput);
      setChatInput('');
    }
  };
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
      <div className="dashboard-content">
        <div className="dashboard-header-row">
          <div className="dashboard-hero">
            <span className="dashboard-title">Reinvent </span>
            <span className="dashboard-subtitle">WHAT'S NEXT.</span>
          </div>
          <div className="dashboard-prompt-library" onClick={() => console.log('Open Prompt Library')}>
            <span className="dashboard-prompt-library-text">Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" className="dashboard-prompt-library-arrow" />
          </div>
        </div>
        <div className="dashboard-cards">
          <div className="dashboard-card">
            <div className="dashboard-card-border" />
            <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="dashboard-card-icon" />
            <p className="dashboard-card-text">
              Identify the <strong>next best move</strong> for your client and account
            </p>
          </div>
          <div className="dashboard-card">
            <div className="dashboard-card-border" />
            <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="dashboard-card-icon" />
            <p className="dashboard-card-text">
              Surface <strong>white-space and growth opportunities</strong>
            </p>
          </div>
          <div className="dashboard-card">
            <div className="dashboard-card-border" />
            <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="dashboard-card-icon" />
            <p className="dashboard-card-text">
              Identify <strong>next-wave reinvention opportunities</strong> in client processes
            </p>
          </div>
        </div>
        <div className="dashboard-dots">
          <div className="dashboard-dot active" />
          <div className="dashboard-dot" />
          <div className="dashboard-dot" />
        </div>
        <div className="dashboard-chat-input">
          <div className="dashboard-chat-placeholder">Ask anything</div>
          <div className="dashboard-chat-controls">
            <div className="dashboard-chat-dropdowns">
              <div className="dashboard-chat-dropdown" onClick={() => setAgentDropdownOpen(!agentDropdownOpen)}>
                <span className="dashboard-chat-dropdown-text">Agent</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="dashboard-chat-dropdown-icon" />
              </div>
              <div className="dashboard-chat-dropdown" onClick={() => setAutoDropdownOpen(!autoDropdownOpen)}>
                <span className="dashboard-chat-dropdown-text">Auto</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="dashboard-chat-dropdown-icon" />
              </div>
            </div>
            <div className="dashboard-chat-actions">
              <button className="dashboard-chat-action-btn" onClick={() => console.log('Add attachment')}>
                <img src={`${BASE}/icons/plus.svg`} alt="add" />
              </button>
              <button className="dashboard-chat-action-btn" onClick={() => console.log('Voice input')}>
                <img src={`${BASE}/icons/microphone-01.svg`} alt="mic" />
              </button>
              <button className="dashboard-chat-action-btn" onClick={handleSubmit}>
                <img src={`${BASE}/icons/arrow-3.svg`} alt="send" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}