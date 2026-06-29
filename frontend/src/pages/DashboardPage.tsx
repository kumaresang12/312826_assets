import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadStats();
  }, []);
  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }
  if (error) {
    return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>;
  }
  if (!stats) return null;
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/datasets')}>
          <div className="stat-label">Total Datasets</div>
          <div className="stat-value">{stats.total_datasets}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/datasets?status=active')}>
          <div className="stat-label">Active Datasets</div>
          <div className="stat-value success">{stats.active_datasets}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/validations?result=passed')}>
          <div className="stat-label">Validations Passed Today</div>
          <div className="stat-value success">{stats.validations_passed_today}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/validations?result=failed')}>
          <div className="stat-label">Validations Failed Today</div>
          <div className="stat-value danger">{stats.validations_failed_today}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Validations Today</div>
          <div className="stat-value">{stats.total_validations_today}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Reconciliations Today</div>
          <div className="stat-value">{stats.total_reconciliations_today}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Match Rate</div>
          <div className={`stat-value ${stats.avg_match_rate !== null && stats.avg_match_rate >= 98 ? 'success' : 'danger'}`}>
            {stats.avg_match_rate !== null ? `${stats.avg_match_rate.toFixed(2)}%` : '-'}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Below Threshold</div>
          <div className={`stat-value ${stats.datasets_below_threshold > 0 ? 'danger' : ''}`}>
            {stats.datasets_below_threshold}
          </div>
        </div>
      </div>
      <div className="recent-section">
        <h2 className="section-title">Recent Validations</h2>
        <div className="card">
          {stats.recent_validations.length === 0 ? (
            <p className="empty-state">No recent validations</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Dataset</th>
                  <th>Type</th>
                  <th>Result</th>
                  <th>Score</th>
                  <th>Executed At</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_validations.map((v) => (
                  <tr key={v.id} className="clickable" onClick={() => navigate('/validations')}>
                    <td>{v.dataset_name}</td>
                    <td>{v.validation_type}</td>
                    <td><span className={`pill pill-${v.result}`}>{v.result}</span></td>
                    <td>{v.score !== null ? `${v.score.toFixed(1)}%` : '-'}</td>
                    <td>{new Date(v.executed_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      <div className="recent-section">
        <h2 className="section-title">Recent Reconciliations</h2>
        <div className="card">
          {stats.recent_reconciliations.length === 0 ? (
            <p className="empty-state">No recent reconciliations</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Dataset</th>
                  <th>Status</th>
                  <th>Match Rate</th>
                  <th>Started At</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_reconciliations.map((r) => (
                  <tr key={r.id} className="clickable" onClick={() => navigate('/reconciliations')}>
                    <td>{r.dataset_name}</td>
                    <td><span className={`pill pill-${r.status}`}>{r.status}</span></td>
                    <td>
                      <span className={`match-rate ${r.match_rate !== null && r.match_rate >= 98 ? 'good' : 'bad'}`}>
                        {r.match_rate !== null ? `${r.match_rate.toFixed(2)}%` : '-'}
                      </span>
                    </td>
                    <td>{new Date(r.started_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}