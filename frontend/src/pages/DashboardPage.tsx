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

  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>;
  if (!stats) return null;

  const statCards = [
    { label: 'Total Projects', value: stats.total_projects, onClick: () => navigate('/projects') },
    { label: 'Active Projects', value: stats.active_projects, onClick: () => navigate('/projects?status=active') },
    { label: 'Total Tasks', value: stats.total_tasks, onClick: () => navigate('/tasks') },
    { label: 'Tasks Todo', value: stats.tasks_todo, onClick: () => navigate('/tasks?status=todo') },
    { label: 'Tasks In Progress', value: stats.tasks_in_progress, onClick: () => navigate('/tasks?status=in_progress') },
    { label: 'Tasks Completed', value: stats.tasks_completed, onClick: () => navigate('/tasks?status=completed') },
    { label: 'Overdue Tasks', value: stats.overdue_tasks, onClick: () => navigate('/tasks') },
    { label: 'Team Members', value: stats.total_team_members, onClick: () => navigate('/team') },
    { label: 'Active Members', value: stats.active_team_members, onClick: () => navigate('/team?is_active=true') }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        {statCards.map(card => (
          <div key={card.label} className="stat-card" onClick={card.onClick}>
            <div className="stat-label">{card.label}</div>
            <div className="stat-value">{card.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}