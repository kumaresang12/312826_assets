import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, BASE } from '../api-client';
import type { DashboardStats } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const handlePromptLibrary = () => {
    navigate('/marketplace');
  };

  const handleCardClick = (index: number) => {
    navigate('/chat');
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-bg-effects">
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-1" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-2" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-3" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-4" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-5" />
        <div className="dashboard-bg-ellipse dashboard-bg-ellipse-6" />
      </div>
      <div className="dashboard-content">
        <div className="dashboard-hero">
          <div className="dashboard-orb">
            <div className="dashboard-orb-inner">
              <div className="dashboard-orb-ring dashboard-orb-ring-outer" />
              <div className="dashboard-orb-ring dashboard-orb-ring-inner" />
              <div className="dashboard-orb-glow-1" />
              <div className="dashboard-orb-glow-2" />
              <div className="dashboard-orb-glow-3" />
              <div className="dashboard-orb-bubbles">
                <div className="dashboard-bubble dashboard-bubble-1" />
                <div className="dashboard-bubble dashboard-bubble-2" />
                <div className="dashboard-bubble dashboard-bubble-3" />
                <div className="dashboard-bubble dashboard-bubble-4" />
                <div className="dashboard-bubble dashboard-bubble-ring-1" />
                <div className="dashboard-bubble dashboard-bubble-ring-2" />
                <div className="dashboard-bubble dashboard-bubble-dot" />
              </div>
              <div className="dashboard-orb-highlight" />
            </div>
          </div>
          <div className="dashboard-title-wrap">
            <div className="dashboard-title">
              <span className="dashboard-title-text">Reinvent </span>
              <span className="dashboard-subtitle">What's Next.</span>
            </div>
            <div className="dashboard-prompt-library" onClick={handlePromptLibrary}>
              <span>Prompt Library</span>
              <img src={`${BASE}/icons/arrow-3-1.svg`} alt="Arrow" />
            </div>
          </div>
          <div className="dashboard-cards">
            <div className="dashboard-card" onClick={() => handleCardClick(0)} style={{ cursor: 'pointer' }}>
              <img src={`${BASE}/icons/stars-01.svg`} alt="Stars" className="dashboard-card-icon" />
              <p className="dashboard-card-text">
                Identify the <strong>next best move</strong> for your client and account​
              </p>
            </div>
            <div className="dashboard-card" onClick={() => handleCardClick(1)} style={{ cursor: 'pointer' }}>
              <img src={`${BASE}/icons/stars-01.svg`} alt="Stars" className="dashboard-card-icon" />
              <p className="dashboard-card-text">
                Surface <strong>white-space and growth opportunities</strong>
              </p>
            </div>
            <div className="dashboard-card" onClick={() => handleCardClick(2)} style={{ cursor: 'pointer' }}>
              <img src={`${BASE}/icons/stars-01.svg`} alt="Stars" className="dashboard-card-icon" />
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
          <div className="dashboard-chat-input">
            <div className="dashboard-chat-box">
              <span className="dashboard-chat-placeholder">Ask anything</span>
              <div className="dashboard-chat-controls">
                <div className="dashboard-chat-dropdown">
                  <span>Agent</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="Dropdown" />
                </div>
                <div className="dashboard-chat-dropdown">
                  <span>Auto</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="Dropdown" />
                </div>
              </div>
              <div className="dashboard-chat-actions">
                <button className="dashboard-chat-action-btn">
                  <img src={`${BASE}/icons/plus.svg`} alt="Plus" />
                </button>
                <button className="dashboard-chat-action-btn">
                  <img src={`${BASE}/icons/microphone-01.svg`} alt="Microphone" />
                </button>
                <div className="dashboard-chat-divider" />
                <button className="dashboard-chat-action-btn">
                  <img src={`${BASE}/icons/arrow-3.svg`} alt="Send" style={{ transform: 'rotate(-90deg)' }} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}