import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_metrics } from '../api-client';
import type { DashboardMetrics } from '../types';

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadMetrics();
  }, []);

  const loadMetrics = async () => {
    try {
      setLoading(true);
      const data = await get_dashboard_metrics();
      setMetrics(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <div className="loading">Loading metrics...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
      </div>
    );
  }

  if (!metrics) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button onClick={loadMetrics} className="btn btn-secondary">
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/candidates')}>
          <div className="stat-value">{metrics.total_candidates}</div>
          <div className="stat-label">Total Candidates</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/positions?status=open')}>
          <div className="stat-value">{metrics.active_positions}</div>
          <div className="stat-label">Active Positions</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/interviews')}>
          <div className="stat-value">{metrics.interviews_this_week}</div>
          <div className="stat-label">Interviews This Week</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{metrics.avg_cycle_time_days.toFixed(1)}</div>
          <div className="stat-label">Avg Cycle Time (days)</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Candidates by Status</h3>
          </div>
          <div className="card-content">
            {Object.entries(metrics.candidates_by_status).map(([status, count]) => (
              <div key={status} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span className={`status-pill status-${status}`}>{status}</span>
                <span>{count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Positions by Tier</h3>
          </div>
          <div className="card-content">
            {Object.entries(metrics.positions_by_tier).map(([tier, count]) => (
              <div key={tier} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span className={`tier-badge tier-${tier}`}>{tier}</span>
                <span>{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}