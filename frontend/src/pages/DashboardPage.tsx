import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const loadSummary = async () => {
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
    loadSummary();
  }, []);

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state">Error: {error}</div>;
  if (!summary) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="refresh-btn" onClick={loadSummary} title="Refresh">🔄</button>
      </div>
      <div className="card-grid">
        <div className="card stat-card" onClick={() => navigate('/components')}>
          <div className="stat-label">Total Components</div>
          <div className="stat-value info">{summary.total_components}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value info">{summary.total_tasks}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/team')}>
          <div className="stat-label">Team Members</div>
          <div className="stat-value">{summary.team_members_count}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Completion</div>
          <div className="stat-value success">{summary.completion_percentage.toFixed(1)}%</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value danger">{summary.overdue_tasks_count}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Avg Proficiency</div>
          <div className="stat-value">{summary.average_proficiency_score.toFixed(1)}</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Components by Status</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div className="stat-card" onClick={() => navigate('/components?status=not_started')} style={{ padding: '0.75rem', display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-gray">Not Started</span>
              <strong>{summary.components_by_status.not_started}</strong>
            </div>
            <div className="stat-card" onClick={() => navigate('/components?status=in_progress')} style={{ padding: '0.75rem', display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-blue">In Progress</span>
              <strong>{summary.components_by_status.in_progress}</strong>
            </div>
            <div className="stat-card" onClick={() => navigate('/components?status=testing')} style={{ padding: '0.75rem', display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-yellow">Testing</span>
              <strong>{summary.components_by_status.testing}</strong>
            </div>
            <div className="stat-card" onClick={() => navigate('/components?status=completed')} style={{ padding: '0.75rem', display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-green">Completed</span>
              <strong>{summary.components_by_status.completed}</strong>
            </div>
            <div className="stat-card" onClick={() => navigate('/components?status=blocked')} style={{ padding: '0.75rem', display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-red">Blocked</span>
              <strong>{summary.components_by_status.blocked}</strong>
            </div>
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Components by Wave</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {[0, 1, 2, 3, 4, 5].map(w => (
              <div key={w} onClick={() => navigate(`/components?wave=${w}`)} className="stat-card" style={{ padding: '0.75rem', display: 'flex', justifyContent: 'space-between', cursor: 'pointer' }}>
                <span className={`wave-badge wave-${w}`}>{w}</span>
                <strong>{summary.components_by_wave[`wave_${w}` as keyof typeof summary.components_by_wave]}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}