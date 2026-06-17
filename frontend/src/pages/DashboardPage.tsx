import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { BASE, get_dashboard_stats, get_recent_activity, create_chat } from '../api-client';
import type { DashboardStatsResponse, ActivityItem } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [activityItems, setActivityItems] = useState<ActivityItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [creatingChat, setCreatingChat] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [statsData, activityData] = await Promise.all([
        get_dashboard_stats(),
        get_recent_activity(10)
      ]);
      setStats(statsData);
      setActivityItems(activityData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewChat = async () => {
    setCreatingChat(true);
    try {
      await create_chat({});
      setToast('New chat created');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCreatingChat(false);
    }
  };

  const handleActivityClick = (item: ActivityItem) => {
    if (item.related_entity_type === 'task') {
      navigate('/worklist');
    } else if (item.related_entity_type === 'project') {
      navigate('/projects');
    }
  };

  const handlePromptLibrary = () => {
    navigate('/marketplace');
  };

  return (
    <Layout>
      <div className="dashboard-main">
        <div className="dashboard-background">
          <div className="bg-ellipse bg-ellipse-1" />
          <div className="bg-ellipse bg-ellipse-2" />
          <div className="bg-ellipse bg-ellipse-3" />
          <div className="bg-ellipse bg-ellipse-4" />
          <div className="bg-ellipse bg-ellipse-5" />
          <div className="bg-vector-main" />
        </div>

        {error && (
          <div className="error-banner">
            <span className="error-banner-text">{error}</span>
            <button className="error-banner-retry" onClick={fetchDashboardData}>
              Retry
            </button>
          </div>
        )}

        <div className="dashboard-hero">
          <div className="hero-header">
            <div className="hero-title-row">
              <span className="hero-title">Reinvent </span>
              <span className="hero-subtitle">What's Next.</span>
            </div>
            <div className="prompt-library-link" onClick={handlePromptLibrary}>
              <span>Prompt Library</span>
              <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" />
            </div>
          </div>

          <div className="hero-cards">
            <div className="hero-card">
              <img
                src={`${BASE}/icons/stars-01.svg`}
                alt="AI"
                className="hero-card-icon"
              />
              <p className="hero-card-text">
                Identify the <strong>next best move</strong> for your client and account​
              </p>
            </div>
            <div className="hero-card">
              <img
                src={`${BASE}/icons/stars-01.svg`}
                alt="AI"
                className="hero-card-icon"
              />
              <p className="hero-card-text">
                Surface <strong>white-space and growth opportunities</strong>
              </p>
            </div>
            <div className="hero-card">
              <img
                src={`${BASE}/icons/stars-01.svg`}
                alt="AI"
                className="hero-card-icon"
              />
              <p className="hero-card-text">
                Identify <strong>next-wave reinvention opportunities</strong> in client processes
              </p>
            </div>
          </div>

          <div className="hero-dots">
            <div className="hero-dot active" />
            <div className="hero-dot" />
            <div className="hero-dot" />
          </div>

          <div className="chat-input-container">
            <div className="chat-input-placeholder">Ask anything</div>
            <div className="chat-input-controls">
              <div className="chat-dropdowns">
                <div className="chat-dropdown">
                  <span>Agent</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="dropdown" />
                </div>
                <div className="chat-dropdown">
                  <span>Auto</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="dropdown" />
                </div>
              </div>
              <div className="chat-actions">
                <button
                  className="chat-action-btn"
                  onClick={handleNewChat}
                  disabled={creatingChat}
                >
                  <img src={`${BASE}/icons/plus.svg`} alt="add" />
                </button>
                <button className="chat-action-btn">
                  <img src={`${BASE}/icons/microphone-01.svg`} alt="mic" />
                </button>
                <button className="chat-send-btn">
                  <img src={`${BASE}/icons/arrow-3.svg`} alt="send" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <span className="footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>

      {toast && <div className="toast">{toast}</div>}

      {isLoading && (
        <div style={{ display: 'none' }}>
          Loading stats: {stats?.pending_tasks}, activity: {activityItems.length}
        </div>
      )}
    </Layout>
  );
}