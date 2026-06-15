import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [chatInput, setChatInput] = useState('');
  const [agentDropdownOpen, setAgentDropdownOpen] = useState(false);
  const [autoDropdownOpen, setAutoDropdownOpen] = useState(false);
  const cards = [
    { text: 'Identify the <strong>next best move</strong> for your client and account' },
    { text: 'Surface <strong>white-space and growth opportunities</strong>' },
    { text: 'Identify <strong>next-wave reinvention opportunities</strong> in client processes' },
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
      <div className="dashboard-hero">
        <div className="dashboard-hero-header">
          <span className="dashboard-hero-title">Reinvent </span>
          <span className="dashboard-hero-subtitle">What's Next.</span>
        </div>
        <div className="dashboard-prompt-library" onClick={() => navigate('/marketplace')}>
          <span className="dashboard-prompt-library-text">Prompt Library</span>
          <svg width="14" height="2" viewBox="0 0 14 2" fill="none">
            <path d="M0 1H14" stroke="#46AFB8" strokeWidth="2"/>
            <path d="M10 1L14 1" stroke="#46AFB8" strokeWidth="2"/>
          </svg>
        </div>
        <div className="dashboard-cards">
          {cards.map((card, i) => (
            <div key={i} className="dashboard-card">
              <svg className="dashboard-card-icon" width="31" height="31" viewBox="0 0 31 31" fill="none">
                <path d="M15.5 2L18 10L26 10L20 15L22 24L15.5 19L9 24L11 15L5 10L13 10L15.5 2Z" stroke="url(#starGrad)" strokeWidth="2"/>
                <defs>
                  <linearGradient id="starGrad" x1="5" y1="2" x2="26" y2="24" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#46AFB8"/><stop offset="1" stopColor="#D9A439"/>
                  </linearGradient>
                </defs>
              </svg>
              <p className="dashboard-card-text" dangerouslySetInnerHTML={{ __html: card.text }} />
            </div>
          ))}
        </div>
        <div className="dashboard-dots">
          <div className="dashboard-dot active" />
          <div className="dashboard-dot" />
          <div className="dashboard-dot" />
        </div>
        <div className="dashboard-chat-input">
          <div className="dashboard-chat-placeholder">Ask anything</div>
          <div className="dashboard-chat-controls">
            <div className="dashboard-chat-dropdown" onClick={() => setAgentDropdownOpen(!agentDropdownOpen)}>
              <span className="dashboard-chat-dropdown-text">Agent</span>
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M4 7L9 12L14 7" stroke="#74777A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <div className="dashboard-chat-dropdown" onClick={() => setAutoDropdownOpen(!autoDropdownOpen)}>
              <span className="dashboard-chat-dropdown-text">Auto</span>
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M4 7L9 12L14 7" stroke="#74777A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
          </div>
          <div className="dashboard-chat-actions">
            <button className="dashboard-chat-action-btn">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M10 4V16M4 10H16" stroke="#74777A" strokeWidth="1" strokeLinecap="round"/>
              </svg>
            </button>
            <button className="dashboard-chat-action-btn" style={{ marginLeft: 8 }}>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M10 3V10M10 10L7 7M10 10L13 7" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
                <rect x="6" y="12" width="8" height="5" rx="1" stroke="#74777A" strokeWidth="1"/>
              </svg>
            </button>
            <button className="dashboard-chat-action-btn" style={{ marginLeft: 8 }}>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M10 3L10 17M10 3L6 7M10 3L14 7" stroke="#74777A" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}