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

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!summary) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="card stat-card" onClick={() => navigate('/modules')}>
          <div className="stat-label">Total Modules</div>
          <div className="stat-value primary">{summary.total_modules}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/modules?status=completed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value success">{summary.modules_completed}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/modules?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value warning">{summary.modules_in_progress}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/modules?status=blocked')}>
          <div className="stat-label">Blocked</div>
          <div className="stat-value danger">{summary.modules_blocked}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="card stat-card">
          <div className="stat-label">Overall Progress</div>
          <div className="stat-value primary">{summary.overall_progress_percent}%</div>
          <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
            <div className="progress-fill" style={{ width: `${summary.overall_progress_percent}%` }} />
          </div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Team Members</div>
          <div className="stat-value primary">{summary.total_team_members}</div>
          <div className="progress-text">{summary.available_members} available</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/risks?status=identified')}>
          <div className="stat-label">Active Risks</div>
          <div className="stat-value warning">{summary.active_risks}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/risks?severity=critical')}>
          <div className="stat-label">Critical Risks</div>
          <div className="stat-value danger">{summary.critical_risks}</div>
        </div>
      </div>
      <div className="card" style={{ padding: '1.5rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Modules by Phase</h3>
        <div className="phase-summary">
          <div className="phase-item">
            <div className="phase-label">Phase 1</div>
            <div className="phase-value" style={{ color: 'var(--color-purple)' }}>{summary.modules_by_phase.phase_1}</div>
          </div>
          <div className="phase-item">
            <div className="phase-label">Phase 2</div>
            <div className="phase-value" style={{ color: 'var(--color-primary)' }}>{summary.modules_by_phase.phase_2}</div>
          </div>
          <div className="phase-item">
            <div className="phase-label">Phase 3</div>
            <div className="phase-value" style={{ color: 'var(--color-teal)' }}>{summary.modules_by_phase.phase_3}</div>
          </div>
          <div className="phase-item">
            <div className="phase-label">Phase 4</div>
            <div className="phase-value" style={{ color: 'var(--color-success)' }}>{summary.modules_by_phase.phase_4}</div>
          </div>
        </div>
      </div>
      <div className="card" style={{ padding: '1.5rem', marginTop: '1rem' }}>
        <h3 style={{ marginBottom: '0.5rem' }}>Training Status</h3>
        <p style={{ color: 'var(--color-text-muted)' }}>
          {summary.training_completed_count} of {summary.total_team_members} team members have completed React training
        </p>
      </div>
    </div>
  );
}