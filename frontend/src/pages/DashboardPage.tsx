import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Services</div>
          <div className="stat-value">{stats.total_services}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{stats.total_tasks}</div>
        </div>
        <div
          className="stat-card clickable"
          onClick={() => navigate('/tasks?status=todo')}
        >
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value" style={{ color: stats.overdue_tasks > 0 ? 'var(--danger)' : 'inherit' }}>
            {stats.overdue_tasks}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg P99 Latency</div>
          <div className="stat-value">
            {stats.avg_p99_latency_ms !== null ? `${stats.avg_p99_latency_ms.toFixed(1)} ms` : 'N/A'}
          </div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="card">
          <h3 style={{ marginBottom: '0.75rem', fontSize: '1rem' }}>Services by Status</h3>
          <div className="status-grid">
            <div className="status-item">
              <span className="status-item-label">Pending</span>
              <span className="status-item-value">{stats.services_by_status.pending}</span>
            </div>
            <div className="status-item">
              <span className="status-item-label">In Progress</span>
              <span className="status-item-value">{stats.services_by_status.in_progress}</span>
            </div>
            <div className="status-item">
              <span className="status-item-label">Testing</span>
              <span className="status-item-value">{stats.services_by_status.testing}</span>
            </div>
            <div className="status-item">
              <span className="status-item-label">Deployed</span>
              <span className="status-item-value">{stats.services_by_status.deployed}</span>
            </div>
            <div className="status-item">
              <span className="status-item-label">Rolled Back</span>
              <span className="status-item-value">{stats.services_by_status.rolled_back}</span>
            </div>
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '0.75rem', fontSize: '1rem' }}>Tasks by Status</h3>
          <div className="status-grid">
            <div className="status-item">
              <span className="status-item-label">Todo</span>
              <span className="status-item-value">{stats.tasks_by_status.todo}</span>
            </div>
            <div className="status-item">
              <span className="status-item-label">In Progress</span>
              <span className="status-item-value">{stats.tasks_by_status.in_progress}</span>
            </div>
            <div className="status-item">
              <span className="status-item-label">Review</span>
              <span className="status-item-value">{stats.tasks_by_status.review}</span>
            </div>
            <div className="status-item">
              <span className="status-item-label">Done</span>
              <span className="status-item-value">{stats.tasks_by_status.done}</span>
            </div>
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '0.75rem', fontSize: '1rem' }}>Recent Benchmarks</h3>
          <div className="status-grid">
            <div className="status-item">
              <span className="status-item-label">Passed</span>
              <span className="status-item-value" style={{ color: 'var(--success)' }}>{stats.recent_benchmarks_passed}</span>
            </div>
            <div className="status-item">
              <span className="status-item-label">Failed</span>
              <span className="status-item-value" style={{ color: 'var(--danger)' }}>{stats.recent_benchmarks_failed}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}