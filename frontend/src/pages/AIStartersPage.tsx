import { BASE } from '../api-client';
export default function AIStartersPage() {
  return (
    <div className="ai-starters-page">
      <div className="ai-starters-bg">
        <div className="bg-ellipse bg-ellipse-1" />
        <div className="bg-ellipse bg-ellipse-2" />
        <div className="bg-ellipse bg-ellipse-3" />
        <div className="bg-ellipse bg-ellipse-4" />
        <div className="bg-ellipse bg-ellipse-5" />
        <div className="bg-ellipse bg-ellipse-6" />
        <div className="bg-gradient-4" />
        <div className="bg-gradient-3" />
        <div className="bg-gradient-2" />
        <div className="bg-gradient-1" />
        <div className="bubble-group">
          <div className="bubble-1" />
          <div className="bubble-2" />
          <div className="bubble-3" />
          <div className="bubble-4" />
          <div className="bubble-ring-1" />
          <div className="bubble-ring-2" />
          <div className="bubble-dot" />
        </div>
        <div className="bubble-highlight" />
      </div>
      <div className="ai-starters-content">
        <div className="hero-section">
          <div className="hero-title-row">
            <span className="hero-title">Reinvent </span>
            <span className="hero-subtitle">What's Next.</span>
          </div>
          <a className="prompt-library-link" href="#">
            <span>Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" style={{ width: 14, height: 2 }} />
          </a>
        </div>
        <div className="starter-cards">
          <div className="starter-card">
            <div className="starter-card-content">
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="starter-card-icon" />
              <p className="starter-card-text">
                Identify the <strong>next best move</strong> for your client and account
              </p>
            </div>
          </div>
          <div className="starter-card">
            <div className="starter-card-content">
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="starter-card-icon" />
              <p className="starter-card-text">
                Surface <strong>white-space and growth opportunities</strong>
              </p>
            </div>
          </div>
          <div className="starter-card">
            <div className="starter-card-content">
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="starter-card-icon" />
              <p className="starter-card-text">
                Identify <strong>next-wave reinvention opportunities</strong> in client processes
              </p>
            </div>
          </div>
        </div>
        <div className="carousel-dots">
          <div className="carousel-dot active" />
          <div className="carousel-dot" />
          <div className="carousel-dot" />
        </div>
        <div className="chat-input-container">
          <span className="chat-input-placeholder">Ask anything</span>
          <div className="chat-input-controls">
            <div className="chat-dropdown">
              <span>Agent</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" />
            </div>
            <div className="chat-dropdown">
              <span>Auto</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" />
            </div>
          </div>
          <div className="chat-action-buttons">
            <button className="chat-action-btn">
              <img src={`${BASE}/icons/plus.svg`} alt="plus" />
            </button>
            <button className="chat-action-btn">
              <img src={`${BASE}/icons/microphone-01.svg`} alt="microphone" />
            </button>
            <button className="chat-action-btn">
              <img src={`${BASE}/icons/arrow-3.svg`} alt="send" style={{ transform: 'rotate(-90deg)' }} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}