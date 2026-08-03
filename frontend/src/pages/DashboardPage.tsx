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
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state">Error: {error}</div>;
  if (!summary) return <div className="empty-state">No data available</div>;
  const statusPillClass = (status: string | null) => {
    switch (status) {
      case 'completed': return 'pill-green';
      case 'in_progress': return 'pill-blue';
      case 'scheduled': return 'pill-gray';
      case 'failed': return 'pill-red';
      case 'rolled_back': return 'pill-orange';
      default: return 'pill-gray';
    }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Task Completion</div>
          <div className="stat-value">{summary.completed_tasks}/{summary.total_tasks}</div>
          <div className="stat-sub">{summary.completion_percentage.toFixed(1)}% complete</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Current Sprint</div>
          <div className="stat-value">Sprint {summary.current_sprint}</div>
          <div className="stat-sub">{summary.in_progress_tasks} in progress, {summary.blocked_tasks} blocked</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Latest Deployment</div>
          <div className="stat-value">{summary.latest_deployment_version || 'N/A'}</div>
          <div className="stat-sub">
            <span className={`pill ${statusPillClass(summary.latest_deployment_status)}`}>
              {summary.latest_deployment_status || 'N/A'}
            </span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Production Rollout</div>
          <div className="stat-value">{summary.production_rollout_percentage}%</div>
          <div className="stat-sub">of users</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Test Coverage</div>
          <div className="stat-value">{summary.test_coverage}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Lighthouse Score</div>
          <div className="stat-value">{summary.lighthouse_score}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Bundle Size</div>
          <div className="stat-value">{summary.bundle_size_kb} KB</div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
        <button className="btn btn-secondary" onClick={() => navigate('/tasks')}>
          View All Tasks →
        </button>
        <button className="btn btn-secondary" onClick={() => navigate('/deployments')}>
          View All Deployments →
        </button>
      </div>
    </div>
  );
}