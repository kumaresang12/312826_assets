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
  if (error) return <div className="toast error">{error}</div>;
  if (!summary) return null;
  const completionPercent = summary.total_components > 0
    ? Math.round((summary.components_completed / summary.total_components) * 100)
    : 0;
  const storyPointsPercent = summary.total_story_points > 0
    ? Math.round((summary.completed_story_points / summary.total_story_points) * 100)
    : 0;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{summary.total_components}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/components?status=completed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value">{summary.components_completed}</div>
        </div>
        <div className="stat-card primary" onClick={() => navigate('/components?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{summary.components_in_progress}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/components?status=blocked')}>
          <div className="stat-label">Blocked</div>
          <div className="stat-value">{summary.components_blocked}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="card">
          <div className="stat-label">Migration Progress</div>
          <div className="stat-value" style={{ marginBottom: '0.5rem' }}>{completionPercent}%</div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${completionPercent}%` }} />
          </div>
        </div>
        <div className="card">
          <div className="stat-label">Story Points Progress</div>
          <div className="stat-value" style={{ marginBottom: '0.5rem' }}>
            {summary.completed_story_points} / {summary.total_story_points}
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${storyPointsPercent}%` }} />
          </div>
        </div>
        <div className="card">
          <div className="stat-label">Rollout Progress</div>
          <div className="stat-value" style={{ marginBottom: '0.5rem' }}>
            {summary.rollout_progress?.toFixed(1) ?? 0}%
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${summary.rollout_progress ?? 0}%` }} />
          </div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="card">
          <div className="stat-label">Average Test Coverage</div>
          <div className={`stat-value ${getScoreClass(summary.average_test_coverage)}`}>
            {summary.average_test_coverage?.toFixed(1) ?? 0}%
          </div>
        </div>
        <div className="card">
          <div className="stat-label">Average Lighthouse Score</div>
          <div className={`stat-value ${getScoreClass(summary.average_lighthouse_score)}`}>
            {summary.average_lighthouse_score?.toFixed(1) ?? 0}
          </div>
        </div>
      </div>
    </div>
  );
}
function getScoreClass(score: number | null | undefined): string {
  if (score === null || score === undefined) return '';
  if (score >= 80) return 'success';
  if (score >= 60) return 'warning';
  return 'danger';
}