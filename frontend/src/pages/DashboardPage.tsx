import React, { useState } from 'react';
export default function DashboardPage() {
  const [chatInput, setChatInput] = useState('');
  const [agentDropdownOpen, setAgentDropdownOpen] = useState(false);
  const [modeDropdownOpen, setModeDropdownOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState('Agent');
  const [selectedMode, setSelectedMode] = useState('Auto');
  const [activeSlide, setActiveSlide] = useState(0);
  const quickActions = [
    { id: 1, text: 'Identify the next best move for your client and account' },
    { id: 2, text: 'Surface white-space and growth opportunities' },
    { id: 3, text: 'Identify next-wave reinvention opportunities in client processes' }
  ];
  const handleQuickAction = (text: string) => {
    setChatInput(text);
  };
  const handleSubmit = () => {
    if (!chatInput.trim()) return;
    console.log('Submitting:', chatInput);
    setChatInput('');
  };
  return (
    <div className="dashboard-page">
      <div className="dashboard-bg-effects">
        <div className="bg-ellipse bg-ellipse-1" />
        <div className="bg-ellipse bg-ellipse-2" />
        <div className="bg-ellipse bg-ellipse-3" />
        <div className="bg-ellipse bg-ellipse-4" />
        <div className="bg-ellipse bg-ellipse-5" />
        <div className="bg-gradient bg-gradient-1" />
        <div className="bg-gradient bg-gradient-2" />
        <div className="bg-gradient bg-gradient-3" />
      </div>
      <div className="dashboard-orb">
        <div className="orb-outer" />
        <div className="orb-inner" />
        <div className="orb-ring-outer" />
        <div className="orb-ring-inner" />
        <div className="orb-glow-1" />
        <div className="orb-glow-2" />
        <div className="orb-glow-3" />
        <div className="orb-glow-4" />
        <div className="orb-dot" />
      </div>
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="hero-title-row">
            <h1 className="hero-title">Reinvent</h1>
            <span className="hero-subtitle">WHAT'S NEXT.</span>
          </div>
          <div className="prompt-library-link">
            <span>Prompt Library</span>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M1 7h12M8 2l5 5-5 5" stroke="var(--color-dark)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </div>
        <div className="quick-actions-container">
          <div className="quick-actions-row">
            {quickActions.map((action, idx) => (
              <div
                key={action.id}
                className="quick-action-card"
                onClick={() => handleQuickAction(action.text)}
              >
                <div className="quick-action-inner">
                  <svg className="quick-action-icon" width="31" height="31" viewBox="0 0 31 31" fill="none">
                    <path d="M15.5 3L18.5 12L27.5 15.5L18.5 19L15.5 28L12.5 19L3.5 15.5L12.5 12L15.5 3Z" stroke="#000000" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <p className="quick-action-text">{action.text}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="carousel-dots">
            {[0, 1, 2].map(i => (
              <div
                key={i}
                className={`carousel-dot ${activeSlide === i ? 'active' : ''}`}
                onClick={() => setActiveSlide(i)}
              />
            ))}
          </div>
        </div>
        <div className="chat-input-container">
          <input
            type="text"
            className="chat-input"
            placeholder="Ask anything"
            value={chatInput}
            onChange={e => setChatInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSubmit()}
          />
          <div className="chat-input-controls">
            <div className="chat-dropdowns">
              <div className="chat-dropdown">
                <button
                  className="chat-dropdown-btn"
                  onClick={() => { setAgentDropdownOpen(!agentDropdownOpen); setModeDropdownOpen(false); }}
                >
                  <span>{selectedAgent}</span>
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                    <path d="M4.5 6.75L9 11.25L13.5 6.75" stroke="var(--color-secondary-text)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
                {agentDropdownOpen && (
                  <div className="chat-dropdown-menu">
                    {['Agent', 'Assistant', 'Expert'].map(opt => (
                      <div key={opt} className="chat-dropdown-item" onClick={() => { setSelectedAgent(opt); setAgentDropdownOpen(false); }}>{opt}</div>
                    ))}
                  </div>
                )}
              </div>
              <div className="chat-dropdown">
                <button
                  className="chat-dropdown-btn"
                  onClick={() => { setModeDropdownOpen(!modeDropdownOpen); setAgentDropdownOpen(false); }}
                >
                  <span>{selectedMode}</span>
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                    <path d="M4.5 6.75L9 11.25L13.5 6.75" stroke="var(--color-secondary-text)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
                {modeDropdownOpen && (
                  <div className="chat-dropdown-menu">
                    {['Auto', 'Manual', 'Guided'].map(opt => (
                      <div key={opt} className="chat-dropdown-item" onClick={() => { setSelectedMode(opt); setModeDropdownOpen(false); }}>{opt}</div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="chat-action-btns">
              <button className="chat-action-btn">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path d="M10 4V16M4 10H16" stroke="var(--color-secondary-text)" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </button>
              <button className="chat-action-btn">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path d="M10 2V10M10 10L6 6M10 10L14 6" stroke="var(--color-secondary-text)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M10 18C14.4183 18 18 14.4183 18 10" stroke="var(--color-secondary-text)" strokeWidth="1.5" strokeLinecap="round"/>
                  <path d="M2 10C2 5.58172 5.58172 2 10 2" stroke="var(--color-secondary-text)" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </button>
              <button className="chat-action-btn chat-submit-btn" onClick={handleSubmit}>
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path d="M10 16V4M10 4L5 9M10 4L15 9" stroke="var(--color-secondary-text)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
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