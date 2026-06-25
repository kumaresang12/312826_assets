import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_summary();
        setSummary(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="empty-state"><div className="empty-state-text">Error: {error}</div></div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/waves')}>
          <div className="stat-label">Total Waves</div>
          <div className="stat-value">{summary.total_waves}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/features')}>
          <div className="stat-label">Total Features</div>
          <div className="stat-value accent">{summary.total_features}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/features')}>
          <div className="stat-label">Features Completed</div>
          <div className="stat-value success">{summary.features_completed}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/features')}>
          <div className="stat-label">Features In Progress</div>
          <div className="stat-value accent">{summary.features_in_progress}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/features')}>
          <div className="stat-label">Features Blocked</div>
          <div className="stat-value danger">{summary.features_blocked}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects')}>
          <div className="stat-label">Total Defects</div>
          <div className="stat-value">{summary.total_defects}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-label">Open Defects</div>
          <div className="stat-value warning">{summary.open_defects}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?severity=critical')}>
          <div className="stat-label">Critical Defects</div>
          <div className="stat-value danger">{summary.critical_defects}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Overall Progress</div>
          <div className="stat-value accent">{summary.overall_progress_percentage}%</div>
          <div className="progress-bar" style={{ marginTop: '12px' }}>
            <div className="progress-fill" style={{ width: `${summary.overall_progress_percentage}%` }}></div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Current Traffic</div>
          <div className="stat-value success">{summary.current_traffic_percentage}%</div>
          <div className="progress-bar" style={{ marginTop: '12px' }}>
            <div className="progress-fill complete" style={{ width: `${summary.current_traffic_percentage}%` }}></div>
          </div>
        </div>
        {summary.active_wave && (
          <div className="stat-card active-wave-card" onClick={() => navigate('/waves')}>
            <div className="stat-label">Active Wave</div>
            <div className="stat-value">{summary.active_wave.name}</div>
            <div className="progress-bar" style={{ marginTop: '12px', background: 'rgba(255,255,255,0.3)' }}>
              <div className="progress-fill" style={{ width: `${summary.active_wave.progress_percentage}%`, background: 'white' }}></div>
            </div>
            <div style={{ marginTop: '8px', fontSize: '14px' }}>{summary.active_wave.progress_percentage}% Complete</div>
          </div>
        )}
      </div>
    </div>
  );
}