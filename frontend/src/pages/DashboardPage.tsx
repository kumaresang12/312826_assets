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
  if (error) return <div className="empty-state"><div className="empty-state-text">Error: {error}</div></div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      {summary.current_phase_name && (
        <div className="current-phase">
          <div className="current-phase-label">Current Phase</div>
          <div className="current-phase-name">{summary.current_phase_name}</div>
          <div className="current-phase-progress">
            <div className="current-phase-progress-fill" style={{ width: `${summary.current_phase_progress ?? 0}%` }} />
          </div>
          <div style={{ marginTop: '0.5rem', fontSize: '0.875rem', opacity: 0.9 }}>{summary.current_phase_progress ?? 0}% Complete</div>
        </div>
      )}
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/phases')}>
          <div className="stat-label">Overall Progress</div>
          <div className="stat-value">{summary.overall_progress_percent}%</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>{summary.completed_phases} of {summary.total_phases} phases complete</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{summary.total_tasks}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=completed')}>
          <div className="stat-label">Completed Tasks</div>
          <div className="stat-value success">{summary.tasks_completed}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{summary.tasks_in_progress}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=blocked')}>
          <div className="stat-label">Blocked Tasks</div>
          <div className="stat-value error">{summary.tasks_blocked}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value warning">{summary.tasks_overdue}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/risks?status=open')}>
          <div className="stat-label">Open Risks</div>
          <div className="stat-value error">{summary.open_risks}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/risks?severity=critical')}>
          <div className="stat-label">Critical Risks</div>
          <div className="stat-value error">{summary.critical_risks}</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <span className="card-title">Quick Links</span>
        </div>
        <div className="card-body" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <span className="link" onClick={() => navigate('/phases')}>View All Phases →</span>
          <span className="link" onClick={() => navigate('/tasks')}>View All Tasks →</span>
          <span className="link" onClick={() => navigate('/risks')}>View RAID Log →</span>
        </div>
      </div>
    </div>
  );
}