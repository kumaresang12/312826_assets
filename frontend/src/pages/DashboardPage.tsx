import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_dashboard_summary();
      setSummary(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!summary) return null;

  const statusColors: Record<string, string> = {
    not_started: 'pill-gray',
    in_progress: 'pill-blue',
    testing: 'pill-yellow',
    deployed: 'pill-purple',
    completed: 'pill-green',
  };

  const priorityColors: Record<string, string> = {
    p0: 'pill-red',
    p1: 'pill-orange',
    p2: 'pill-yellow',
    p3: 'pill-gray',
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadData}>↻ Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{summary.total_applications}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-label">Open Defects</div>
          <div className="stat-value">{summary.open_defects}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Test Coverage</div>
          <div className="stat-value">{summary.average_test_coverage?.toFixed(1) ?? 0}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Overall Progress</div>
          <div className="stat-value">{summary.overall_progress}%</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-header">Applications by Status</div>
          <div className="card-body">
            {Object.entries(summary.applications_by_status).map(([status, count]) => (
              <div
                key={status}
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0', cursor: 'pointer' }}
                onClick={() => navigate(`/applications?status=${status}`)}
              >
                <span className={`pill ${statusColors[status]}`}>{status.replace('_', ' ')}</span>
                <span style={{ fontWeight: 600 }}>{count}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-header">Applications by Wave</div>
          <div className="card-body">
            {Object.entries(summary.applications_by_wave).map(([wave, count]) => (
              <div
                key={wave}
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0', cursor: 'pointer' }}
                onClick={() => navigate(`/applications?wave=${wave.replace('wave_', '')}`)}
              >
                <span>{wave.replace('_', ' ').replace('wave', 'Wave')}</span>
                <span style={{ fontWeight: 600 }}>{count}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-header">Defects by Priority</div>
          <div className="card-body">
            {Object.entries(summary.defects_by_priority).map(([priority, count]) => (
              <div
                key={priority}
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0', cursor: 'pointer' }}
                onClick={() => navigate(`/defects?priority=${priority}`)}
              >
                <span className={`pill ${priorityColors[priority]}`}>{priority.toUpperCase()}</span>
                <span style={{ fontWeight: 600 }}>{count}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-header">Overall Progress</div>
          <div className="card-body">
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${summary.overall_progress}%` }} />
            </div>
            <div className="progress-text">{summary.overall_progress}% Complete</div>
          </div>
        </div>
      </div>
    </div>
  );
}