import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  if (loading) return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  if (error) return <div className="empty-state"><div className="empty-icon">❌</div>{error}</div>;
  if (!summary) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadSummary}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-value">{summary.total_components}</div>
          <div className="stat-label">Total Components</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=completed')}>
          <div className="stat-value" style={{ color: 'var(--success)' }}>{summary.components_by_status.completed}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=in_progress')}>
          <div className="stat-value" style={{ color: 'var(--info)' }}>{summary.components_by_status.in_progress}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=blocked')}>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>{summary.components_by_status.blocked}</div>
          <div className="stat-label">Blocked</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>{summary.overdue_components_count}</div>
          <div className="stat-label">Overdue Components</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-value" style={{ color: 'var(--warning)' }}>{summary.open_defects}</div>
          <div className="stat-label">Open Defects</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{summary.completion_percentage.toFixed(1)}%</div>
          <div className="stat-label">Completion Rate</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.completed_story_points}/{summary.total_story_points}</div>
          <div className="stat-label">Story Points Completed</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.team_members_count}</div>
          <div className="stat-label">Team Members</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.average_test_coverage?.toFixed(1) ?? 'N/A'}%</div>
          <div className="stat-label">Avg Test Coverage</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginTop: '1.5rem' }}>
        <div className="card">
          <div className="card-header">Components by Phase</div>
          <div className="card-body">
            {Object.entries(summary.components_by_phase).map(([phase, count]) => (
              <div key={phase} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
                <span>{phase.replace('_', ' ').toUpperCase()}</span>
                <strong>{count}</strong>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-header">Defects by Severity</div>
          <div className="card-body">
            {Object.entries(summary.defects_by_severity).map(([sev, count]) => (
              <div key={sev} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
                <span className={`pill pill-${sev === 'p0' ? 'red' : sev === 'p1' ? 'orange' : sev === 'p2' ? 'yellow' : 'gray'}`}>{sev.toUpperCase()}</span>
                <strong>{count}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}