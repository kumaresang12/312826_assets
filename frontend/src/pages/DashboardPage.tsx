function DashboardPage() {
  return (
    <div className="dashboard-page">
      <div className="dashboard-bg">
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-1"></div>
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-2"></div>
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-3"></div>
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-4"></div>
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-5"></div>
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-6"></div>
      </div>
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <h1 className="dashboard-hero-title">Reinvent</h1>
          <p className="dashboard-hero-subtitle">What's Next.</p>
          <a href="#" className="dashboard-hero-link">
            <span className="dashboard-hero-link-text">Prompt Library</span>
            <span className="dashboard-hero-link-arrow"></span>
          </a>
        </div>
        <div className="dashboard-cards">
          <div className="dashboard-card">
            <svg className="dashboard-card-icon" width="31" height="31" viewBox="0 0 31 31" fill="none">
              <path d="M15.5 5.5l7 7-7 7-7-7z" stroke="#000000" strokeWidth="2"/>
            </svg>
            <p className="dashboard-card-text">Identify the next best move for your client and account</p>
          </div>
          <div className="dashboard-card">
            <svg className="dashboard-card-icon" width="31" height="31" viewBox="0 0 31 31" fill="none">
              <path d="M15.5 5.5l7 7-7 7-7-7z" stroke="#000000" strokeWidth="2"/>
            </svg>
            <p className="dashboard-card-text">Surface white-space and growth opportunities</p>
          </div>
          <div className="dashboard-card">
            <svg className="dashboard-card-icon" width="31" height="31" viewBox="0 0 31 31" fill="none">
              <path d="M15.5 5.5l7 7-7 7-7-7z" stroke="#000000" strokeWidth="2"/>
            </svg>
            <p className="dashboard-card-text">Identify next-wave reinvention opportunities in client processes</p>
          </div>
        </div>
        <div className="dashboard-dots">
          <div className="dashboard-dot active"></div>
          <div className="dashboard-dot"></div>
          <div className="dashboard-dot"></div>
        </div>
        <div className="dashboard-input-section">
          <div className="dashboard-input-wrap">
            <input type="text" className="dashboard-input" placeholder="Ask anything" />
            <div className="dashboard-input-controls">
              <div className="dashboard-input-select">
                <span>Agent</span>
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M5 7l4 4 4-4" stroke="#74777A" strokeWidth="2"/>
                </svg>
              </div>
              <div className="dashboard-input-select">
                <span>Auto</span>
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M5 7l4 4 4-4" stroke="#74777A" strokeWidth="2"/>
                </svg>
              </div>
              <div className="dashboard-input-actions">
                <button className="dashboard-input-btn" aria-label="Add attachment">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M10 6v8M6 10h8" stroke="#74777A" strokeWidth="1"/>
                  </svg>
                </button>
                <button className="dashboard-input-btn" aria-label="Voice input">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M10 3a2 2 0 0 1 2 2v5a2 2 0 1 1-4 0V5a2 2 0 0 1 2-2z" stroke="#74777A" strokeWidth="1"/>
                    <path d="M6 10a4 4 0 0 0 8 0M10 14v3" stroke="#74777A" strokeWidth="1"/>
                  </svg>
                </button>
                <button className="dashboard-input-btn" aria-label="Send">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M3 10l14-7-7 14-2-7-5-0z" stroke="#74777A" strokeWidth="1"/>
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

export default DashboardPage;