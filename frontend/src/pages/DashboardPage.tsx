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
  if (error) return <div className="card" style={{ color: 'var(--error)' }}>Error: {error}</div>;
  if (!summary) return null;
  const stats = [
    { label: 'Total Modules', value: summary.total_modules, onClick: () => navigate('/modules') },
    { label: 'Completed Modules', value: summary.completed_modules, onClick: () => navigate('/modules?status=completed') },
    { label: 'Overall Progress', value: `${summary.overall_progress.toFixed(1)}%`, onClick: () => navigate('/modules') },
    { label: 'Total Tasks', value: summary.total_tasks, onClick: () => navigate('/tasks') },
    { label: 'Tasks Done', value: summary.tasks_done, onClick: () => navigate('/tasks?status=done') },
    { label: 'In Progress', value: summary.tasks_in_progress, onClick: () => navigate('/tasks?status=in_progress') },
    { label: 'Blocked Tasks', value: summary.tasks_blocked, onClick: () => navigate('/tasks?status=blocked') },
    { label: 'Overdue Tasks', value: summary.overdue_tasks, onClick: () => navigate('/tasks') },
    { label: 'Total Story Points', value: summary.total_story_points, onClick: () => navigate('/tasks') },
    { label: 'Completed Points', value: summary.completed_story_points, onClick: () => navigate('/tasks?status=done') },
    { label: 'Team Size', value: summary.team_size, onClick: () => navigate('/team') },
    { label: 'React/Angular Ratio', value: summary.react_angular_ratio.toFixed(2), onClick: () => navigate('/modules') },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadData}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
          Refresh
        </button>
      </div>
      <div className="stats-grid">
        {stats.map(stat => (
          <div key={stat.label} className="stat-card" onClick={stat.onClick}>
            <div className="stat-label">{stat.label}</div>
            <div className="stat-value">{stat.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}