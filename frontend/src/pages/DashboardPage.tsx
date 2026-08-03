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
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!summary) return null;
  const phaseColors: Record<string, string> = {
    foundation: 'var(--purple)',
    critical_path: 'var(--danger)',
    core_features: 'var(--info)',
    advanced_features: 'var(--teal)',
    stabilization: 'var(--success)'
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{summary.total_tasks}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed</div>
          <div className="stat-value success">{summary.tasks_completed}</div>
          <div className="stat-label">{summary.completion_percentage.toFixed(1)}% complete</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">In Progress</div>
          <div className="stat-value" style={{ color: 'var(--info)' }}>{summary.tasks_in_progress}</div>
        </div>
        <div className="stat-card clickable" onClick={() => navigate('/tasks?status=blocked')}>
          <div className="stat-label">Blocked</div>
          <div className="stat-value danger">{summary.tasks_blocked}</div>
        </div>
        <div className="stat-card clickable" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Overdue</div>
          <div className="stat-value warning">{summary.overdue_tasks_count}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Team Members</div>
          <div className="stat-value">{summary.team_members_count}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Quality Passing</div>
          <div className="stat-value success">{summary.quality_metrics_passing}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Quality Failing</div>
          <div className="stat-value danger">{summary.quality_metrics_failing}</div>
        </div>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '1rem', fontSize: '1.125rem' }}>Tasks by Phase</h2>
        <div className="phase-cards">
          {Object.entries(summary.tasks_by_phase).map(([phase, count]) => (
            <div key={phase} className="phase-card" style={{ borderLeft: `4px solid ${phaseColors[phase] || 'var(--gray)'}` }}>
              <div className="phase-name">{phase.replace(/_/g, ' ')}</div>
              <div className="phase-count">{count}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}