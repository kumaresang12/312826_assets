import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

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

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p className="empty-state-text">Error: {error}</p></div>;
  if (!summary) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>

      <div className="stats-grid">
        <div className="card stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{summary.total_applications}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/applications?status=in_progress')}>
          <div className="stat-label">Applications In Progress</div>
          <div className="stat-value info">{summary.applications_in_progress}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/applications?status=completed')}>
          <div className="stat-label">Applications Completed</div>
          <div className="stat-value success">{summary.applications_completed}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/waves')}>
          <div className="stat-label">Total Waves</div>
          <div className="stat-value">{summary.total_waves}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/waves?status=in_progress')}>
          <div className="stat-label">Waves In Progress</div>
          <div className="stat-value info">{summary.waves_in_progress}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/waves?status=completed')}>
          <div className="stat-label">Waves Completed</div>
          <div className="stat-value success">{summary.waves_completed}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{summary.total_tasks}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/tasks?status=completed')}>
          <div className="stat-label">Tasks Completed</div>
          <div className="stat-value success">{summary.tasks_completed}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/tasks?status=blocked')}>
          <div className="stat-label">Tasks Blocked</div>
          <div className="stat-value error">{summary.tasks_blocked}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Tasks Overdue</div>
          <div className="stat-value warning">{summary.tasks_overdue}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <h3 className="section-title">Overall Progress</h3>
          <div className="progress-wrapper" style={{ marginTop: '1rem' }}>
            <div className="progress-bar" style={{ width: '200px', height: '12px' }}>
              <div className="progress-fill" style={{ width: `${summary.overall_progress_percent}%` }} />
            </div>
            <span className="progress-text" style={{ fontSize: '1rem', fontWeight: 600 }}>
              {summary.overall_progress_percent}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}