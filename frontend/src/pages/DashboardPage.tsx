import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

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

  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="empty-state"><div className="empty-state-title">Error</div><p>{error}</p></div>;
  if (!summary) return null;

  const stats = [
    { label: 'Total Modules', value: summary.total_modules, onClick: () => navigate('/modules') },
    { label: 'Completed', value: summary.modules_completed, onClick: () => navigate('/modules?status=completed') },
    { label: 'In Progress', value: summary.modules_in_progress, onClick: () => navigate('/modules?status=in_progress') },
    { label: 'Not Started', value: summary.modules_not_started, onClick: () => navigate('/modules?status=not_started') },
    { label: 'Team Members', value: summary.team_members_count, onClick: () => navigate('/team') },
    { label: 'Deployments This Week', value: summary.deployments_this_week, onClick: () => navigate('/deployments') },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        {stats.map(stat => (
          <div key={stat.label} className="stat-card" onClick={stat.onClick}>
            <div className="stat-value">{stat.value}</div>
            <div className="stat-label">{stat.label}</div>
          </div>
        ))}
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{summary.overall_progress_percent.toFixed(1)}%</div>
          <div className="stat-label">Overall Progress</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">Week {summary.current_week}/{summary.total_weeks}</div>
          <div className="stat-label">Timeline</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.successful_deployments}</div>
          <div className="stat-label">Successful Deployments</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.rolled_back_deployments}</div>
          <div className="stat-label">Rolled Back</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.average_test_coverage.toFixed(1)}%</div>
          <div className="stat-label">Avg Test Coverage</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.total_training_hours_completed}h</div>
          <div className="stat-label">Training Hours</div>
        </div>
      </div>
    </div>
  );
}