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
  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  }
  if (error) {
    return <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div></div>;
  }
  if (!stats) return null;
  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card primary" onClick={() => navigate('/components')}>
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{stats.total_components}</div>
        </div>
        <div className="stat-card info" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{stats.total_tasks}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value">{stats.overdue_tasks_count}</div>
        </div>
        <div className="stat-card success">
          <div className="stat-label">Avg Coverage</div>
          <div className="stat-value">{stats.average_coverage_percent.toFixed(1)}%</div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '24px' }}>
        <div className="card-header">
          <div className="section-title">
            Components by Status
            <a href="#" className="view-all-link" onClick={(e) => { e.preventDefault(); navigate('/components'); }}>View All</a>
          </div>
        </div>
        <div className="card-body">
          <div className="stats-grid">
            <div className="stat-card" onClick={() => navigate('/components?migration_status=pending')}>
              <div className="stat-label">Pending</div>
              <div className="stat-value">{stats.components_by_status.pending}</div>
            </div>
            <div className="stat-card info" onClick={() => navigate('/components?migration_status=in_progress')}>
              <div className="stat-label">In Progress</div>
              <div className="stat-value">{stats.components_by_status.in_progress}</div>
            </div>
            <div className="stat-card success" onClick={() => navigate('/components?migration_status=completed')}>
              <div className="stat-label">Completed</div>
              <div className="stat-value">{stats.components_by_status.completed}</div>
            </div>
            <div className="stat-card purple" onClick={() => navigate('/components?migration_status=verified')}>
              <div className="stat-label">Verified</div>
              <div className="stat-value">{stats.components_by_status.verified}</div>
            </div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '24px' }}>
        <div className="card-header">
          <div className="section-title">
            Tasks by Status
            <a href="#" className="view-all-link" onClick={(e) => { e.preventDefault(); navigate('/tasks'); }}>View All</a>
          </div>
        </div>
        <div className="card-body">
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Todo</div>
              <div className="stat-value">{stats.tasks_by_status.todo}</div>
            </div>
            <div className="stat-card info">
              <div className="stat-label">In Progress</div>
              <div className="stat-value">{stats.tasks_by_status.in_progress}</div>
            </div>
            <div className="stat-card warning">
              <div className="stat-label">Review</div>
              <div className="stat-value">{stats.tasks_by_status.review}</div>
            </div>
            <div className="stat-card success">
              <div className="stat-label">Done</div>
              <div className="stat-value">{stats.tasks_by_status.done}</div>
            </div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Components by Category</div>
        <div className="card-body">
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Atoms</div>
              <div className="stat-value">{stats.components_by_category.atom}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Molecules</div>
              <div className="stat-value">{stats.components_by_category.molecule}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Organisms</div>
              <div className="stat-value">{stats.components_by_category.organism}</div>
            </div>
            <div className="stat-card success">
              <div className="stat-label">Meeting Coverage</div>
              <div className="stat-value">{stats.components_meeting_coverage_threshold}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}