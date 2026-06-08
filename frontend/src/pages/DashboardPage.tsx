import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [agentType, setAgentType] = useState('Agent');
  const [modeType, setModeType] = useState('Auto');
  const [activeSlide, setActiveSlide] = useState(0);
  const suggestions = [
    { id: 1, text: 'Identify the next best move for your client and account' },
    { id: 2, text: 'Surface white-space and growth opportunities' },
    { id: 3, text: 'Identify next-wave reinvention opportunities in client processes' }
  ];
  const handleSubmit = () => {
    if (query.trim()) {
      console.log('Submitting query:', query);
    }
  };
  const handleSuggestionClick = (text: string) => {
    setQuery(text);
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
      </div>
      <div className="dashboard-orb">
        <div className="orb-outer" />
        <div className="orb-inner" />
        <div className="orb-ring orb-ring-1" />
        <div className="orb-ring orb-ring-2" />
        <div className="orb-dot orb-dot-1" />
        <div className="orb-dot orb-dot-2" />
        <div className="orb-dot orb-dot-3" />
      </div>
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="hero-header">
            <h1 className="hero-title">Reinvent</h1>
            <span className="hero-subtitle">WHAT'S NEXT.</span>
          </div>
          <div className="prompt-library-link">
            <span>Prompt Library</span>
            <svg width="14" height="2" viewBox="0 0 14 2" fill="none">
              <path d="M0 1H14" stroke="var(--color-dashboard-accent)" strokeWidth="2" />
            </svg>
          </div>
        </div>
        <div className="suggestion-cards">
          {suggestions.map((s, idx) => (
            <button key={s.id} className="suggestion-card" onClick={() => handleSuggestionClick(s.text)}>
              <div className="suggestion-card-inner">
                <div className="suggestion-icon">
                  <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
                    <path d="M13 2L14.5 9.5L22 11L14.5 12.5L13 20L11.5 12.5L4 11L11.5 9.5L13 2Z" stroke="var(--color-dashboard-dark)" strokeWidth="2" strokeLinejoin="round" />
                    <path d="M20 4L21 7L24 8L21 9L20 12L19 9L16 8L19 7L20 4Z" stroke="var(--color-dashboard-dark)" strokeWidth="1.5" strokeLinejoin="round" />
                  </svg>
                </div>
                <p className="suggestion-text">{s.text}</p>
              </div>
            </button>
          ))}
        </div>
        <div className="carousel-dots">
          {[0, 1, 2].map(i => (
            <button key={i} className={`carousel-dot ${activeSlide === i ? 'active' : ''}`} onClick={() => setActiveSlide(i)} aria-label={`Slide ${i + 1}`} />
          ))}
        </div>
        <div className="chat-input-container">
          <div className="chat-input-wrapper">
            <input type="text" className="chat-input" placeholder="Ask anything" value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSubmit()} />
            <div className="chat-input-controls">
              <div className="chat-dropdowns">
                <div className="chat-dropdown">
                  <span>{agentType}</span>
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                    <path d="M5 7L9 11L13 7" stroke="var(--color-dashboard-secondary)" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </div>
                <div className="chat-dropdown">
                  <span>{modeType}</span>
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                    <path d="M5 7L9 11L13 7" stroke="var(--color-dashboard-secondary)" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </div>
              </div>
              <div className="chat-actions">
                <button className="chat-action-btn" aria-label="Add attachment">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M10 4V16M4 10H16" stroke="var(--color-dashboard-secondary)" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </button>
                <button className="chat-action-btn" aria-label="Voice input">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <rect x="7" y="2" width="6" height="10" rx="3" stroke="var(--color-dashboard-secondary)" strokeWidth="1.5" />
                    <path d="M4 10C4 13.3137 6.68629 16 10 16C13.3137 16 16 13.3137 16 10" stroke="var(--color-dashboard-secondary)" strokeWidth="1.5" strokeLinecap="round" />
                    <path d="M10 16V18" stroke="var(--color-dashboard-secondary)" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </button>
                <button className="chat-action-btn chat-submit" onClick={handleSubmit} aria-label="Send">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M10 16V4M10 4L5 9M10 4L15 9" stroke="var(--color-dashboard-secondary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}