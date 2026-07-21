import { BASE } from "../api-client";

export default function Dashboard() {
  return (
    <div className="dashboard-container">
      <div className="dashboard-hero">
        <p className="dashboard-tagline">Ask anything</p>
        <h1 className="dashboard-title">
          <span className="dashboard-highlight">What's Next.</span>
        </h1>
        <p className="dashboard-subtitle">
          Identify the next best actions with AI-powered insights
        </p>

        <div className="dashboard-search">
          <input
            type="text"
            className="dashboard-search-input"
            placeholder="Ask anything..."
          />
          <div className="dashboard-search-actions">
            <button className="dashboard-search-btn">
              <img src={`${BASE}/icons/microphone-01.svg`} alt="Voice" width="18" height="18" />
            </button>
            <button className="dashboard-search-submit">
              <img src={`${BASE}/icons/arrow-3.svg`} alt="Submit" width="20" height="20" />
            </button>
          </div>
        </div>

        <div className="dashboard-cards">
          <div className="dashboard-card">
            <div className="dashboard-card-icon">
              <img src={`${BASE}/icons/stars-01.svg`} alt="" width="24" height="24" />
            </div>
            <span className="dashboard-card-title">Agent</span>
          </div>
          <div className="dashboard-card">
            <div className="dashboard-card-icon">
              <img src={`${BASE}/icons/svg-35.svg`} alt="" width="24" height="24" />
            </div>
            <span className="dashboard-card-title">Auto</span>
          </div>
          <div className="dashboard-card">
            <div className="dashboard-card-icon">
              <img src={`${BASE}/icons/layers-three-02.svg`} alt="" width="24" height="24" />
            </div>
            <span className="dashboard-card-title">Reinvent</span>
          </div>
          <div className="dashboard-card">
            <div className="dashboard-card-icon">
              <img src={`${BASE}/icons/clipboard-check.svg`} alt="" width="24" height="24" />
            </div>
            <span className="dashboard-card-title">Prompt Library</span>
          </div>
        </div>
      </div>
    </div>
  );
}
