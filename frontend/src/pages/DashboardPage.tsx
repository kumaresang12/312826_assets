import { BASE } from '../api-client';
export default function DashboardPage() {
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
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="dashboard-hero-row">
            <span className="dashboard-title">Reinvent </span>
            <span className="dashboard-subtitle">WHAT'S NEXT.</span>
            <div className="dashboard-prompt-link">
              <span className="dashboard-prompt-link-text">Prompt Library</span>
              <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" className="dashboard-prompt-link-arrow" />
            </div>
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
        <div className="dashboard-input-container">
          <span className="dashboard-input-placeholder">Ask anything</span>
          <div className="dashboard-input-row">
            <div className="dashboard-input-selects">
              <div className="dashboard-select">
                <span className="dashboard-select-text">Agent</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="dashboard-select-chevron" />
              </div>
              <div className="dashboard-select">
                <span className="dashboard-select-text">Auto</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="dashboard-select-chevron" />
              </div>
            </div>
            <div className="dashboard-input-actions">
              <button className="dashboard-input-btn">
                <img src={`${BASE}/icons/plus.svg`} alt="plus" />
              </button>
              <button className="dashboard-input-btn">
                <img src={`${BASE}/icons/microphone-01.svg`} alt="microphone" />
              </button>
              <button className="dashboard-input-btn">
                <img src={`${BASE}/icons/arrow-3.svg`} alt="send" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}