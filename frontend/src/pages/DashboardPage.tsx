import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { BASE, get_dashboard_summary } from '../api-client';
import type { DashboardSummaryResponse } from '../types';

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCarouselDot, setActiveCarouselDot] = useState(0);

  useEffect(() => {
    const fetchDashboardSummary = async () => {
      try {
        setIsLoading(true);
        const data = await get_dashboard_summary();
        setSummary(data);
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchDashboardSummary();
  }, []);

  const handleRetry = () => {
    setError(null);
    setIsLoading(true);
    get_dashboard_summary()
      .then(data => {
        setSummary(data);
        setError(null);
      })
      .catch(e => setError((e as Error).message))
      .finally(() => setIsLoading(false));
  };

  return (
    <Layout>
      <div className="dashboard-content">
        <div className="dashboard-bg">
          <div className="bg-ellipse bg-ellipse-1"></div>
          <div className="bg-ellipse bg-ellipse-2"></div>
          <div className="bg-ellipse bg-ellipse-3"></div>
          <div className="bg-ellipse bg-ellipse-4"></div>
          <div className="bg-ellipse bg-ellipse-5"></div>
          <div className="bg-vector bg-vector-1"></div>
        </div>
        <div className="hero-bubble">
          <div className="hero-bubble-outer"></div>
          <div className="hero-bubble-glow"></div>
          <div className="hero-bubble-fill"></div>
          <div className="hero-bubble-inner"></div>
          <div className="hero-bubble-ring"></div>
          <div className="hero-decorations">
            <div className="hero-dec-ellipse hero-dec-1"></div>
            <div className="hero-dec-ellipse hero-dec-2"></div>
            <div className="hero-dec-ellipse hero-dec-3"></div>
            <div className="hero-dec-ellipse hero-dec-4"></div>
            <div className="hero-dec-ring hero-dec-ring-1"></div>
            <div className="hero-dec-ring hero-dec-ring-2"></div>
            <div className="hero-dec-dot"></div>
          </div>
          <div className="hero-small-dot"></div>
        </div>
        <div className="main-content">
          {error && (
            <div className="error-banner">
              <span>{error}</span>
              <button onClick={handleRetry}>Retry</button>
            </div>
          )}
          {isLoading ? (
            <div className="loading-state">
              <div className="skeleton-card"></div>
              <div className="skeleton-card"></div>
              <div className="skeleton-card"></div>
            </div>
          ) : (
            <>
              <div className="hero-section">
                <div className="hero-title-row" style={{ position: 'relative' }}>
                  <h1 className="hero-title">Reinvent </h1>
                  <span className="hero-subtitle">What's Next.</span>
                  <a className="prompt-library-link">
                    <span className="prompt-library-text">Prompt Library</span>
                    <img src={`${BASE}/icons/arrow-3-1.svg`} alt="Arrow" className="prompt-library-arrow" />
                  </a>
                </div>
              </div>
              <div className="feature-cards">
                <div className="feature-card">
                  <img src={`${BASE}/icons/stars-01.svg`} alt="Star" className="feature-card-icon" />
                  <p className="feature-card-text">
                    Identify the <strong>next best move</strong> for your client and account
                  </p>
                </div>
                <div className="feature-card">
                  <img src={`${BASE}/icons/stars-01.svg`} alt="Star" className="feature-card-icon" />
                  <p className="feature-card-text">
                    Surface <strong>white-space and growth opportunities</strong>
                  </p>
                </div>
                <div className="feature-card">
                  <img src={`${BASE}/icons/stars-01.svg`} alt="Star" className="feature-card-icon" />
                  <p className="feature-card-text">
                    Identify <strong>next-wave reinvention opportunities</strong> in client processes
                  </p>
                </div>
              </div>
              <div className="carousel-dots">
                {[0, 1, 2].map(idx => (
                  <div
                    key={idx}
                    className={`carousel-dot ${activeCarouselDot === idx ? 'active' : ''}`}
                    onClick={() => setActiveCarouselDot(idx)}
                  ></div>
                ))}
              </div>
              <div className="chat-input-container">
                <span className="chat-input-placeholder">Ask anything</span>
                <div className="chat-input-row">
                  <div className="chat-dropdowns">
                    <div className="chat-dropdown">
                      <span className="chat-dropdown-text">Agent</span>
                      <img src={`${BASE}/icons/chevron-down.svg`} alt="Chevron" className="chat-dropdown-icon" />
                    </div>
                    <div className="chat-dropdown">
                      <span className="chat-dropdown-text">Auto</span>
                      <img src={`${BASE}/icons/chevron-down.svg`} alt="Chevron" className="chat-dropdown-icon" />
                    </div>
                  </div>
                  <div className="chat-actions">
                    <button className="chat-action-btn">
                      <img src={`${BASE}/icons/plus.svg`} alt="Add" />
                    </button>
                    <button className="chat-action-btn">
                      <img src={`${BASE}/icons/microphone-01.svg`} alt="Mic" />
                    </button>
                    <button className="chat-action-btn send-btn">
                      <img src={`${BASE}/icons/arrow-3.svg`} alt="Send" />
                    </button>
                  </div>
                </div>
              </div>
              {summary && summary.recent_activity.length === 0 && (
                <div className="empty-state">
                  <p>Welcome! Start exploring to see recent activity here.</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}