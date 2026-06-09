import { useState } from 'react';

export default function AIStartersPage() {
  const [query, setQuery] = useState('');
  const [activeSlide, setActiveSlide] = useState(0);

  const starterCards = [
    { text: 'Identify the next best move for your client and account', highlight: ['next best', 'move'] },
    { text: 'Surface white-space and growth opportunities', highlight: ['white-space and', 'growth opportunities'] },
    { text: 'Identify next-wave reinvention opportunities in client processes', highlight: ['reinvention opportunities'] },
  ];

  return (
    <div className="ai-starters-page">
      <div className="ai-starters-bg">
        <div className="bg-ellipse bg-ellipse-1" />
        <div className="bg-ellipse bg-ellipse-2" />
        <div className="bg-ellipse bg-ellipse-3" />
        <div className="bg-ellipse bg-ellipse-4" />
        <div className="bg-ellipse bg-ellipse-5" />
        <div className="bg-gradient-blob bg-blob-1" />
        <div className="bg-gradient-blob bg-blob-2" />
        <div className="bg-orb">
          <div className="orb-ring orb-ring-outer" />
          <div className="orb-ring orb-ring-inner" />
          <div className="orb-glow" />
        </div>
      </div>
      <div className="ai-starters-content">
        <div className="hero-section">
          <div className="hero-header">
            <h1 className="hero-title">Reinvent </h1>
            <span className="hero-subtitle">WHAT'S NEXT.</span>
          </div>
          <div className="prompt-library-link">
            <span>Prompt Library</span>
            <div className="arrow-icon" />
          </div>
        </div>
        <div className="starter-cards">
          {starterCards.map((card, index) => (
            <div key={index} className="starter-card">
              <div className="starter-card-border" />
              <div className="starter-card-content">
                <div className="starter-card-icon">
                  <img src="/icons/stars-01.svg" alt="AI" style={{ width: 26, height: 26 }} />
                </div>
                <p className="starter-card-text">
                  {card.text.split(' ').map((word, i) => {
                    const isHighlight = card.highlight.some(h => h.includes(word.toLowerCase().replace(/[^a-z]/g, '')));
                    return <span key={i} className={isHighlight ? 'highlight' : ''}>{word} </span>;
                  })}
                </p>
              </div>
            </div>
          ))}
        </div>
        <div className="pagination-dots">
          {[0, 1, 2].map((i) => (
            <button
              key={i}
              className={`dot ${activeSlide === i ? 'active' : ''}`}
              onClick={() => setActiveSlide(i)}
            />
          ))}
        </div>
        <div className="chat-input-container">
          <div className="chat-input-wrapper">
            <input
              type="text"
              className="chat-input"
              placeholder="Ask anything"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <div className="chat-input-controls">
              <div className="dropdown-group">
                <div className="dropdown-btn">
                  <span>Agent</span>
                  <img src="/icons/chevron-down.svg" alt="" style={{ width: 18, height: 18 }} />
                </div>
                <div className="dropdown-btn">
                  <span>Auto</span>
                  <img src="/icons/chevron-down.svg" alt="" style={{ width: 18, height: 18 }} />
                </div>
              </div>
              <div className="action-buttons">
                <button className="action-btn">
                  <img src="/icons/plus.svg" alt="Add" style={{ width: 20, height: 20 }} />
                </button>
                <button className="action-btn">
                  <img src="/icons/microphone-01.svg" alt="Voice" style={{ width: 20, height: 20 }} />
                </button>
                <button className="action-btn submit-btn">
                  <div className="submit-arrow" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}