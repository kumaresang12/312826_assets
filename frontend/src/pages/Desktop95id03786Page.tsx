import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, get_dashboard_summary, get_recent_tasks } from '../api-client';
import type { DashboardSummaryResponse, RecentTasksResponse } from '../types';

const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [recentTasks, setRecentTasks] = useState<RecentTasksResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [summaryData, tasksData] = await Promise.all([
          get_dashboard_summary(),
          get_recent_tasks(5)
        ]);
        setSummary(summaryData);
        setRecentTasks(tasksData);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, []);

  const handleTaskClick = () => {
    navigate('/worklist');
  };

  return (
    <div className="dashboard-container">
      <div className="hero-section">
        <div className="hero-graphic">
          <svg width="660" height="300" viewBox="0 0 660 300" fill="none" style={{ position: 'absolute', top: 0, left: 0 }}>
            <defs>
              <linearGradient id="orb-gradient-1" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#9FDCE1" />
                <stop offset="100%" stopColor="#EFE3CB" />
              </linearGradient>
              <linearGradient id="orb-gradient-2" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#9FDCE1" />
                <stop offset="100%" stopColor="#EFE3CB" />
              </linearGradient>
              <filter id="blur-orb" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur in="SourceGraphic" stdDeviation="25" />
              </filter>
              <filter id="blur-orb-light" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur in="SourceGraphic" stdDeviation="47" />
              </filter>
            </defs>
            <ellipse cx="330" cy="150" rx="330" ry="150" fill="url(#orb-gradient-1)" opacity="0.2" filter="url(#blur-orb)" />
            <ellipse cx="330" cy="150" rx="260" ry="130" fill="white" filter="url(#blur-orb-light)" />
            <ellipse cx="330" cy="150" rx="253" ry="127" fill="white" filter="url(#blur-orb)" />
            <ellipse cx="330" cy="150" rx="330" ry="150" stroke="url(#orb-gradient-2)" strokeWidth="8" fill="none" opacity="0.5" filter="url(#blur-orb)" />
            <ellipse cx="330" cy="150" rx="330" ry="150" stroke="url(#orb-gradient-2)" strokeWidth="1" fill="none" opacity="0.5" />
            <circle cx="560" cy="80" r="36" fill="url(#orb-gradient-1)" opacity="0.2" filter="url(#blur-orb)" />
            <circle cx="590" cy="55" r="26" fill="url(#orb-gradient-1)" opacity="0.3" filter="url(#blur-orb)" />
            <circle cx="612" cy="38" r="11" fill="url(#orb-gradient-1)" opacity="0.3" filter="url(#blur-orb)" />
            <circle cx="520" cy="95" r="50" fill="url(#orb-gradient-1)" opacity="0.3" filter="url(#blur-orb)" />
            <circle cx="535" cy="110" r="35" stroke="white" strokeWidth="8" fill="none" opacity="0.6" filter="url(#blur-orb)" />
            <circle cx="590" cy="68" r="13" stroke="white" strokeWidth="3" fill="none" opacity="0.6" filter="url(#blur-orb)" />
            <circle cx="620" cy="42" r="4" fill="white" opacity="0.6" filter="url(#blur-orb)" />
            <circle cx="580" cy="115" r="10" fill="white" opacity="0.3" />
          </svg>
        </div>
        <div className="hero-headline">
          <span className="headline-text">Reinvent </span>
          <span className="headline-subtitle">What's Next.</span>
          <div className="prompt-library-link">
            <span className="prompt-library-text">Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" style={{ width: 14, height: 14 }} />
          </div>
        </div>
        {isLoading ? (
          <div className="feature-cards">
            <div className="skeleton skeleton-card" />
            <div className="skeleton skeleton-card" />
            <div className="skeleton skeleton-card" />
          </div>
        ) : error ? (
          <div style={{ color: 'var(--color-secondary)', padding: '20px' }}>{error}</div>
        ) : (
          <div className="feature-cards">
            <div className="feature-card">
              <div className="feature-card-border" />
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="feature-card-icon" style={{ width: 31, height: 31 }} />
              <p className="feature-card-text">
                Identify the <strong>next best move</strong> for your client and account
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-card-border" />
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="feature-card-icon" style={{ width: 31, height: 31 }} />
              <p className="feature-card-text">
                Surface <strong>white-space and growth opportunities</strong>
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-card-border" />
              <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="feature-card-icon" style={{ width: 31, height: 31 }} />
              <p className="feature-card-text">
                Identify <strong>next-wave reinvention opportunities</strong> in client processes
              </p>
            </div>
          </div>
        )}
        <div className="carousel-dots">
          <div className="carousel-dot carousel-dot-active" />
          <div className="carousel-dot" />
          <div className="carousel-dot" />
        </div>
        {isLoading ? (
          <div className="skeleton skeleton-input" />
        ) : (
          <div className="ask-input-container">
            <span className="ask-input-placeholder">Ask anything</span>
            <div className="ask-input-controls">
              <div className="ask-input-dropdowns">
                <button className="dropdown-btn">
                  <span className="dropdown-text">Agent</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 18, height: 18 }} />
                </button>
                <button className="dropdown-btn">
                  <span className="dropdown-text">Auto</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 18, height: 18 }} />
                </button>
              </div>
              <div className="ask-input-actions">
                <button className="action-btn" aria-label="Add">
                  <img src={`${BASE}/icons/plus.svg`} alt="plus" style={{ width: 20, height: 20 }} />
                </button>
                <button className="action-btn" aria-label="Voice">
                  <img src={`${BASE}/icons/microphone-01.svg`} alt="microphone" style={{ width: 20, height: 20 }} />
                </button>
                <button className="action-btn" aria-label="Send">
                  <img src={`${BASE}/icons/arrow-3.svg`} alt="send" style={{ width: 13, height: 13 }} />
                </button>
              </div>
            </div>
          </div>
        )}
        {!isLoading && summary && (
          <div style={{ marginTop: 40, display: 'none' }}>
            <div>Pending Tasks: {summary.pending_tasks}</div>
            <div>Completed Today: {summary.completed_tasks_today}</div>
            <div>Active Projects: {summary.active_projects}</div>
            <div>Clients: {summary.clients_count}</div>
          </div>
        )}
        {!isLoading && recentTasks && recentTasks.items.length > 0 && (
          <div style={{ marginTop: 20, display: 'none' }}>
            {recentTasks.items.map(task => (
              <div key={task.id} onClick={handleTaskClick} style={{ cursor: 'pointer' }}>
                {task.step_name} - {task.task_type}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;