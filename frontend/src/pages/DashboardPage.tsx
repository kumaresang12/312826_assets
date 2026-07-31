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
  if (error) return <div className="empty-state"><div className="empty-state-text">Error: {error}</div></div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value primary">{summary.total_applications}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{summary.total_tasks}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value danger">{summary.overdue_tasks}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Average Progress</div>
          <div className="stat-value success">{summary.average_progress_percent.toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Test Pass Rate</div>
          <div className="stat-value">{summary.recent_test_pass_rate !== null ? `${summary.recent_test_pass_rate.toFixed(1)}%` : 'N/A'}</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem', fontWeight: 600 }}>Applications by Status</h3>
          <div className="status-grid">
            <div className="status-item" onClick={() => navigate('/applications?status=not_started')}>
              <div className="status-item-value">{summary.applications_by_status.not_started}</div>
              <div className="status-item-label">Not Started</div>
            </div>
            <div className="status-item" onClick={() => navigate('/applications?status=in_progress')}>
              <div className="status-item-value" style={{ color: 'var(--primary)' }}>{summary.applications_by_status.in_progress}</div>
              <div className="status-item-label">In Progress</div>
            </div>
            <div className="status-item" onClick={() => navigate('/applications?status=testing')}>
              <div className="status-item-value" style={{ color: 'var(--warning)' }}>{summary.applications_by_status.testing}</div>
              <div className="status-item-label">Testing</div>
            </div>
            <div className="status-item" onClick={() => navigate('/applications?status=deployed')}>
              <div className="status-item-value" style={{ color: 'var(--purple)' }}>{summary.applications_by_status.deployed}</div>
              <div className="status-item-label">Deployed</div>
            </div>
            <div className="status-item" onClick={() => navigate('/applications?status=completed')}>
              <div className="status-item-value" style={{ color: 'var(--success)' }}>{summary.applications_by_status.completed}</div>
              <div className="status-item-label">Completed</div>
            </div>
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem', fontWeight: 600 }}>Tasks by Status</h3>
          <div className="status-grid">
            <div className="status-item">
              <div className="status-item-value">{summary.tasks_by_status.pending}</div>
              <div className="status-item-label">Pending</div>
            </div>
            <div className="status-item">
              <div className="status-item-value" style={{ color: 'var(--primary)' }}>{summary.tasks_by_status.in_progress}</div>
              <div className="status-item-label">In Progress</div>
            </div>
            <div className="status-item">
              <div className="status-item-value" style={{ color: 'var(--danger)' }}>{summary.tasks_by_status.blocked}</div>
              <div className="status-item-label">Blocked</div>
            </div>
            <div className="status-item">
              <div className="status-item-value" style={{ color: 'var(--success)' }}>{summary.tasks_by_status.completed}</div>
              <div className="status-item-label">Completed</div>
            </div>
            <div className="status-item">
              <div className="status-item-value">{summary.tasks_by_status.cancelled}</div>
              <div className="status-item-label">Cancelled</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}