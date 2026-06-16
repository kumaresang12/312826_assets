import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, get_dashboard_summary, get_recent_activity, create_chat } from '../api-client';
import type { DashboardSummaryResponse, ActivityItem } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creatingChat, setCreatingChat] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [summaryData, activityData] = await Promise.all([
          get_dashboard_summary(),
          get_recent_activity(10)
        ]);
        setSummary(summaryData);
        setActivity(activityData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleNewChat = async () => {
    setCreatingChat(true);
    try {
      const chat = await create_chat({});
      navigate(`/chats/${chat.id}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCreatingChat(false);
    }
  };

  const handlePromptLibraryClick = () => {
    navigate('/marketplace');
  };

  return (
    <Layout>
      <div className="dashboard-background">
        <div className="bg-ellipse bg-ellipse-1"></div>
        <div className="bg-ellipse bg-ellipse-2"></div>
        <div className="bg-ellipse bg-ellipse-3"></div>
        <div className="bg-ellipse bg-ellipse-4"></div>
        <div className="bg-ellipse bg-ellipse-5"></div>
        <div className="bg-ellipse bg-ellipse-6"></div>
      </div>

      <div className="hero-visual">
        <div className="hero-visual-inner">
          <div className="hero-bubble-glow"></div>
          <div className="hero-bubble-outer"></div>
          <div className="hero-bubble-inner"></div>
          <div className="hero-bubble-stroke"></div>
        </div>
        <div className="hero-decorative-bubbles">
          <div className="decorative-bubble decorative-bubble-1"></div>
          <div className="decorative-bubble decorative-bubble-2"></div>
          <div className="decorative-bubble decorative-bubble-3"></div>
          <div className="decorative-bubble decorative-bubble-4"></div>
          <div className="decorative-bubble decorative-ring-1"></div>
          <div className="decorative-bubble decorative-ring-2"></div>
          <div className="decorative-bubble decorative-dot"></div>
        </div>
        <div className="hero-small-dot"></div>
      </div>

      <div className="dashboard-main-content">
        {error && (
          <div style={{ color: 'red', marginBottom: '16px', padding: '12px', background: '#fee', borderRadius: '8px' }}>
            {error}
            <button onClick={() => window.location.reload()} style={{ marginLeft: '12px' }}>Retry</button>
          </div>
        )}

        <div className="hero-section">
          <div className="hero-header">
            <h1 className="hero-title">Reinvent </h1>
            <span className="hero-subtitle">What's Next.</span>
            <div className="prompt-library-link" onClick={handlePromptLibraryClick}>
              <span className="prompt-library-text">Prompt Library</span>
              <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" className="prompt-library-arrow" style={{ width: '14px', height: '14px' }} />
            </div>
          </div>

          <div className="feature-cards">
            <div className="feature-card">
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="feature-card-icon" style={{ width: '31px', height: '31px' }} />
              <p className="feature-card-text">
                Identify the <strong>next best move</strong> for your client and account
              </p>
            </div>
            <div className="feature-card">
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="feature-card-icon" style={{ width: '31px', height: '31px' }} />
              <p className="feature-card-text">
                Surface <strong>white-space and growth opportunities</strong>
              </p>
            </div>
            <div className="feature-card">
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="feature-card-icon" style={{ width: '31px', height: '31px' }} />
              <p className="feature-card-text">
                Identify <strong>next-wave reinvention opportunities</strong> in client processes
              </p>
            </div>
          </div>

          <div className="carousel-dots">
            <div className="carousel-dot active"></div>
            <div className="carousel-dot"></div>
            <div className="carousel-dot"></div>
          </div>

          <div className="chat-input-container">
            <span className="chat-input-placeholder">Ask anything</span>
            <div className="chat-input-controls">
              <div className="chat-input-selects">
                <div className="chat-select">
                  <span className="chat-select-text">Agent</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="chat-select-icon" style={{ width: '18px', height: '18px' }} />
                </div>
                <div className="chat-select">
                  <span className="chat-select-text">Auto</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" className="chat-select-icon" style={{ width: '18px', height: '18px' }} />
                </div>
              </div>
              <div className="chat-input-actions">
                <button className="chat-action-btn" onClick={handleNewChat} disabled={creatingChat}>
                  <img src={`${BASE}/icons/plus.svg`} alt="plus" className="chat-action-icon" style={{ width: '20px', height: '20px' }} />
                </button>
                <button className="chat-action-btn">
                  <img src={`${BASE}/icons/microphone-01.svg`} alt="mic" className="chat-action-icon" style={{ width: '20px', height: '20px' }} />
                </button>
                <button className="chat-action-btn">
                  <img src={`${BASE}/icons/arrow-3.svg`} alt="send" className="chat-action-icon" style={{ width: '20px', height: '20px', transform: 'rotate(-90deg)' }} />
                </button>
              </div>
            </div>
          </div>
        </div>

        <span className="footer-copyright">© 2026 Accenture. All rights reserved.</span>
      </div>
    </Layout>
  );
}