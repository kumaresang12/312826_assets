import { useState, useEffect } from 'react';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';
export default function DashboardPage() {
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
  if (error) return <div className="card"><p style={{ color: 'var(--color-danger)' }}>Error: {error}</p></div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Applications</div>
          <div className="stat-value primary">{summary.total_applications}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Waves</div>
          <div className="stat-value">{summary.total_waves}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{summary.total_tasks}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value danger">{summary.overdue_tasks}</div>
        </div>
      </div>
      <div className="stat-card" style={{ marginBottom: '1.5rem' }}>
        <div className="stat-label">Migration Progress</div>
        <div className="stat-value success">{summary.migration_progress_percent.toFixed(1)}%</div>
        <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
          <div className="progress-fill" style={{ width: `${summary.migration_progress_percent}%` }}></div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
        <div className="card">
          <div className="card-title">Applications by Status</div>
          <div className="status-breakdown">
            <div className="status-item"><span className="status-dot" style={{ background: 'var(--color-gray-400)' }}></span>Not Started: {summary.applications_by_status.not_started}</div>
            <div className="status-item"><span className="status-dot" style={{ background: 'var(--color-primary)' }}></span>In Progress: {summary.applications_by_status.in_progress}</div>
            <div className="status-item"><span className="status-dot" style={{ background: 'var(--color-success)' }}></span>Migrated: {summary.applications_by_status.migrated}</div>
            <div className="status-item"><span className="status-dot" style={{ background: 'var(--color-purple)' }}></span>Validated: {summary.applications_by_status.validated}</div>
            <div className="status-item"><span className="status-dot" style={{ background: 'var(--color-danger)' }}></span>Retired: {summary.applications_by_status.retired}</div>
          </div>
        </div>
        <div className="card">
          <div className="card-title">Waves by Status</div>
          <div className="status-breakdown">
            <div className="status-item"><span className="status-dot" style={{ background: 'var(--color-gray-400)' }}></span>Planned: {summary.waves_by_status.planned}</div>
            <div className="status-item"><span className="status-dot" style={{ background: 'var(--color-primary)' }}></span>In Progress: {summary.waves_by_status.in_progress}</div>
            <div className="status-item"><span className="status-dot" style={{ background: 'var(--color-success)' }}></span>Completed: {summary.waves_by_status.completed}</div>
            <div className="status-item"><span className="status-dot" style={{ background: 'var(--color-warning)' }}></span>On Hold: {summary.waves_by_status.on_hold}</div>
          </div>
        </div>
        <div className="card">
          <div className="card-title">Tasks by Status</div>
          <div className="status-breakdown">
            <div className="status-item"><span className="status-dot" style={{ background: 'var(--color-gray-400)' }}></span>Pending: {summary.tasks_by_status.pending}</div>
            <div className="status-item"><span className="status-dot" style={{ background: 'var(--color-primary)' }}></span>In Progress: {summary.tasks_by_status.in_progress}</div>
            <div className="status-item"><span className="status-dot" style={{ background: 'var(--color-success)' }}></span>Completed: {summary.tasks_by_status.completed}</div>
            <div className="status-item"><span className="status-dot" style={{ background: 'var(--color-warning)' }}></span>Blocked: {summary.tasks_by_status.blocked}</div>
            <div className="status-item"><span className="status-dot" style={{ background: 'var(--color-danger)' }}></span>Failed: {summary.tasks_by_status.failed}</div>
          </div>
        </div>
      </div>
    </div>
  );
}