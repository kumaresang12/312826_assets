import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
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

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        Loading dashboard...
      </div>
    );
  }

  if (error) {
    return <div className="card card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  }

  if (!summary) return null;

  const appStats = [
    { label: 'Total Applications', value: summary.total_applications, onClick: () => navigate('/applications') },
    { label: 'Migrated', value: summary.applications_migrated, className: 'success', onClick: () => navigate('/applications?status=migrated') },
    { label: 'In Progress', value: summary.applications_in_progress, className: 'primary', onClick: () => navigate('/applications?status=in_progress') },
    { label: 'Not Started', value: summary.applications_not_started, className: 'warning', onClick: () => navigate('/applications?status=not_started') },
    { label: 'Failed', value: summary.applications_failed, className: 'danger', onClick: () => navigate('/applications?status=failed') }
  ];

  const waveStats = [
    { label: 'Total Waves', value: summary.total_waves, onClick: () => navigate('/waves') },
    { label: 'Active Waves', value: summary.active_waves, className: 'primary', onClick: () => navigate('/waves?status=in_progress') }
  ];

  const taskStats = [
    { label: 'Total Tasks', value: summary.total_tasks, onClick: () => navigate('/tasks') },
    { label: 'Completed', value: summary.tasks_completed, className: 'success', onClick: () => navigate('/tasks?status=completed') },
    { label: 'Overdue', value: summary.tasks_overdue, className: 'danger', onClick: () => navigate('/tasks') }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <h3 style={{ marginBottom: '0.75rem', color: 'var(--gray-700)' }}>Applications</h3>
      <div className="stats-grid">
        {appStats.map(stat => (
          <div key={stat.label} className={`stat-card ${stat.className || ''}`} onClick={stat.onClick}>
            <div className="stat-value">{stat.value}</div>
            <div className="stat-label">{stat.label}</div>
          </div>
        ))}
      </div>
      <h3 style={{ marginBottom: '0.75rem', color: 'var(--gray-700)' }}>Waves</h3>
      <div className="stats-grid">
        {waveStats.map(stat => (
          <div key={stat.label} className={`stat-card ${stat.className || ''}`} onClick={stat.onClick}>
            <div className="stat-value">{stat.value}</div>
            <div className="stat-label">{stat.label}</div>
          </div>
        ))}
      </div>
      <h3 style={{ marginBottom: '0.75rem', color: 'var(--gray-700)' }}>Tasks</h3>
      <div className="stats-grid">
        {taskStats.map(stat => (
          <div key={stat.label} className={`stat-card ${stat.className || ''}`} onClick={stat.onClick}>
            <div className="stat-value">{stat.value}</div>
            <div className="stat-label">{stat.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}