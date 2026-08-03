import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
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

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="card stat-card" onClick={() => navigate('/components')}>
          <div className="stat-label">Total Components</div>
          <div className="stat-value primary">{stats.total_components}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/components?status=migrated')}>
          <div className="stat-label">Migrated</div>
          <div className="stat-value success">{stats.migrated_components}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/components?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value warning">{stats.in_progress_components}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/components?status=pending')}>
          <div className="stat-label">Pending</div>
          <div className="stat-value">{stats.pending_components}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Migration Progress</div>
          <div className="stat-value primary">{stats.migration_percentage.toFixed(1)}%</div>
          <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
            <div className={`progress-fill ${stats.migration_percentage >= 80 ? 'green' : stats.migration_percentage >= 50 ? 'yellow' : 'red'}`} style={{ width: `${stats.migration_percentage}%` }} />
          </div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Avg Test Coverage</div>
          <div className="stat-value">{stats.average_test_coverage.toFixed(1)}%</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/issues?status=open')}>
          <div className="stat-label">Open Issues</div>
          <div className="stat-value warning">{stats.open_issues}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/issues?severity=critical')}>
          <div className="stat-label">Critical Issues</div>
          <div className="stat-value error">{stats.critical_issues}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/team')}>
          <div className="stat-label">Team Size</div>
          <div className="stat-value">{stats.team_size}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/team?proficiency=react_proficient')}>
          <div className="stat-label">React Proficient</div>
          <div className="stat-value success">{stats.react_proficient_count}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Avg Training Hours</div>
          <div className="stat-value">{stats.average_training_hours.toFixed(1)}</div>
        </div>
      </div>
      <div className="card" style={{ padding: '1.5rem' }}>
        <div className="breakdown-section">
          <h3 className="breakdown-title">Components by Wave</h3>
          <div className="breakdown-grid">
            {Object.entries(stats.components_by_wave).map(([wave, count]) => (
              <div key={wave} className="breakdown-item">
                <div className="breakdown-value">{count}</div>
                <div className="breakdown-label">{wave.replace('_', ' ')}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="breakdown-section">
          <h3 className="breakdown-title">Components by Status</h3>
          <div className="breakdown-grid">
            {Object.entries(stats.components_by_status).map(([status, count]) => (
              <div key={status} className="breakdown-item">
                <div className="breakdown-value">{count}</div>
                <div className="breakdown-label">{status.replace('_', ' ')}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}