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
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/modules')}>
          <div className="stat-label">Total Modules</div>
          <div className="stat-value info">{stats.total_modules}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/modules?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value warning">{stats.modules_in_progress}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/modules?status=deployed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value success">{stats.modules_completed}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Overall Progress</div>
          <div className="stat-value info">{stats.overall_progress_percent}%</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value info">{stats.total_tasks}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=done')}>
          <div className="stat-label">Tasks Done</div>
          <div className="stat-value success">{stats.tasks_done}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=todo')}>
          <div className="stat-label">Tasks Overdue</div>
          <div className="stat-value danger">{stats.tasks_overdue}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/audits?result=failed')}>
          <div className="stat-label">Audits Failed</div>
          <div className="stat-value danger">{stats.audits_failed}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/audits?result=passed')}>
          <div className="stat-label">Audits Passed</div>
          <div className="stat-value success">{stats.audits_passed}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/audits?result=pending')}>
          <div className="stat-label">Audits Pending</div>
          <div className="stat-value warning">{stats.audits_pending}</div>
        </div>
      </div>
    </div>
  );
}