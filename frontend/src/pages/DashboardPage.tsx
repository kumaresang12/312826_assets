import { useState } from 'react';
export default function DashboardPage() {
  const [chatInput, setChatInput] = useState('');
  const [activeSlide, setActiveSlide] = useState(0);
  const [agentOpen, setAgentOpen] = useState(false);
  const [modeOpen, setModeOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState('Agent');
  const [selectedMode, setSelectedMode] = useState('Auto');
  const promptCards = [
    { id: 1, text: 'Identify the next best move for your client and account', highlight: 'next best move' },
    { id: 2, text: 'Surface white-space and growth opportunities', highlight: 'white-space and growth opportunities' },
    { id: 3, text: 'Identify next-wave reinvention opportunities in client processes', highlight: 'reinvention opportunities' }
  ];
  const handleSubmit = () => {
    if (chatInput.trim()) {
      console.log('Submitting:', chatInput);
      setChatInput('');
    }
  };
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };
  const renderHighlightedText = (text: string, highlight: string) => {
    const parts = text.split(new RegExp(`(${highlight})`, 'gi'));
    return parts.map((part, i) => 
      part.toLowerCase() === highlight.toLowerCase() 
        ? <span key={i} className="dashboard-card-highlight">{part}</span>
        : <span key={i}>{part}</span>
    );
  };
  return (
    <div className="dashboard-page">
      <div className="dashboard-bg">
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-1" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-2" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-3" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-4" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-5" />
        <div className="dashboard-bg-gradient dashboard-bg-gradient-1" />
        <div className="dashboard-bg-gradient dashboard-bg-gradient-2" />
        <div className="dashboard-bg-orb" />
      </div>
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="dashboard-title-row">
            <h1 className="dashboard-title">Reinvent</h1>
            <span className="dashboard-subtitle">WHAT'S NEXT.</span>
            <a href="#" className="dashboard-prompt-link">
              <span>Prompt Library</span>
              <img src="/icons/arrow-3-1.svg" alt="arrow" style={{width:'14px',height:'14px'}} />
            </a>
          </div>
          <div className="dashboard-cards">
            {promptCards.map((card, idx) => (
              <button key={card.id} className="dashboard-card" onClick={() => setChatInput(card.text)}>
                <div className="dashboard-card-inner">
                  <div className="dashboard-card-icon">
                    <img src="/icons/stars-01.svg" alt="stars" style={{width:'31px',height:'31px'}} />
                  </div>
                  <p className="dashboard-card-text">
                    {renderHighlightedText(card.text, card.highlight)}
                  </p>
                </div>
                <div className="dashboard-card-border" />
              </button>
            ))}
          </div>
          <div className="dashboard-dots">
            {[0, 1, 2].map(i => (
              <button key={i} className={`dashboard-dot ${activeSlide === i ? 'active' : ''}`} onClick={() => setActiveSlide(i)} />
            ))}
          </div>
        </div>
        <div className="dashboard-chat-box">
          <input
            type="text"
            className="dashboard-chat-input"
            placeholder="Ask anything"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <div className="dashboard-chat-controls">
            <div className="dashboard-chat-dropdowns">
              <div className="dashboard-dropdown">
                <button className="dashboard-dropdown-btn" onClick={() => setAgentOpen(!agentOpen)}>
                  <span>{selectedAgent}</span>
                  <img src="/icons/chevron-down.svg" alt="chevron" style={{width:'18px',height:'18px'}} />
                </button>
                {agentOpen && (
                  <div className="dashboard-dropdown-menu">
                    {['Agent', 'Assistant', 'Expert'].map(opt => (
                      <button key={opt} className="dashboard-dropdown-item" onClick={() => { setSelectedAgent(opt); setAgentOpen(false); }}>{opt}</button>
                    ))}
                  </div>
                )}
              </div>
              <div className="dashboard-dropdown">
                <button className="dashboard-dropdown-btn" onClick={() => setModeOpen(!modeOpen)}>
                  <span>{selectedMode}</span>
                  <img src="/icons/chevron-down.svg" alt="chevron" style={{width:'18px',height:'18px'}} />
                </button>
                {modeOpen && (
                  <div className="dashboard-dropdown-menu">
                    {['Auto', 'Manual', 'Guided'].map(opt => (
                      <button key={opt} className="dashboard-dropdown-item" onClick={() => { setSelectedMode(opt); setModeOpen(false); }}>{opt}</button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="dashboard-chat-actions">
              <button className="dashboard-chat-action-btn">
                <img src="/icons/plus.svg" alt="plus" style={{width:'20px',height:'20px'}} />
              </button>
              <button className="dashboard-chat-action-btn">
                <img src="/icons/microphone-01.svg" alt="microphone" style={{width:'20px',height:'20px'}} />
              </button>
              <button className="dashboard-chat-action-btn dashboard-chat-send" onClick={handleSubmit}>
                <img src="/icons/arrow-3.svg" alt="send" style={{width:'14px',height:'14px'}} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}