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

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div></div>;
  if (!stats) return null;

  const completionPct = stats.completion_percentage?.toFixed(1) ?? '0';

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card accent" onClick={() => navigate('/components')}>
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{stats.total_components}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?migration_status=pending')}>
          <div className="stat-label">Pending</div>
          <div className="stat-value">{stats.components_by_status?.pending ?? 0}</div>
        </div>
        <div className="stat-card info" onClick={() => navigate('/components?migration_status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{stats.components_by_status?.in_progress ?? 0}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/components?migration_status=review')}>
          <div className="stat-label">In Review</div>
          <div className="stat-value">{stats.components_by_status?.review ?? 0}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/components?migration_status=completed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value">{stats.components_by_status?.completed ?? 0}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card accent" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{stats.total_tasks}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/tasks?status=blocked')}>
          <div className="stat-label">Blocked Tasks</div>
          <div className="stat-value">{stats.tasks_by_status?.blocked ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completion</div>
          <div className="stat-value">{completionPct}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Estimated Hours</div>
          <div className="stat-value">{stats.total_estimated_hours?.toFixed(1) ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Actual Hours</div>
          <div className="stat-value">{stats.total_actual_hours?.toFixed(1) ?? 0}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="card">
          <div className="card-header">Components by Type</div>
          <div className="card-body">
            <div className="detail-row"><span className="detail-label">Atom</span><span className="detail-value">{stats.components_by_type?.atom ?? 0}</span></div>
            <div className="detail-row"><span className="detail-label">Molecule</span><span className="detail-value">{stats.components_by_type?.molecule ?? 0}</span></div>
            <div className="detail-row"><span className="detail-label">Organism</span><span className="detail-value">{stats.components_by_type?.organism ?? 0}</span></div>
            <div className="detail-row"><span className="detail-label">Page</span><span className="detail-value">{stats.components_by_type?.page ?? 0}</span></div>
          </div>
        </div>
        <div className="card">
          <div className="card-header">Tasks by Status</div>
          <div className="card-body">
            <div className="detail-row"><span className="detail-label">To Do</span><span className="detail-value">{stats.tasks_by_status?.todo ?? 0}</span></div>
            <div className="detail-row"><span className="detail-label">In Progress</span><span className="detail-value">{stats.tasks_by_status?.in_progress ?? 0}</span></div>
            <div className="detail-row"><span className="detail-label">Blocked</span><span className="detail-value">{stats.tasks_by_status?.blocked ?? 0}</span></div>
            <div className="detail-row"><span className="detail-label">Done</span><span className="detail-value">{stats.tasks_by_status?.done ?? 0}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}