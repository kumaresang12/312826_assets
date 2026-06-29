import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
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
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
        <div className="stats-grid">
          {[...Array(7)].map((_, i) => (
            <div key={i} className="loading-skeleton skeleton-card" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
        <div className="card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--error)' }}>
          Error: {error}
        </div>
      </div>
    );
  }

  if (!stats) return null;

  const statCards = [
    { label: 'Total Projects', value: stats.total_projects, variant: 'primary', onClick: () => navigate('/projects') },
    { label: 'Active Projects', value: stats.active_projects, variant: 'success', onClick: () => navigate('/projects?status=active') },
    { label: 'Total Tasks', value: stats.total_tasks, variant: 'info', onClick: () => navigate('/tasks') },
    { label: 'Tasks To Do', value: stats.tasks_todo, variant: 'warning', onClick: () => navigate('/tasks?status=todo') },
    { label: 'In Progress', value: stats.tasks_in_progress, variant: 'info', onClick: () => navigate('/tasks?status=in_progress') },
    { label: 'Completed', value: stats.tasks_done, variant: 'success', onClick: () => navigate('/tasks?status=done') },
    { label: 'Overdue Tasks', value: stats.overdue_tasks, variant: 'error', onClick: () => navigate('/tasks') }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        {statCards.map((card, i) => (
          <div key={i} className={`stat-card ${card.variant}`} onClick={card.onClick}>
            <div className="stat-label">{card.label}</div>
            <div className="stat-value">{card.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}