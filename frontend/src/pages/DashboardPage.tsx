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
  if (error) return <div className="empty-state"><h3>Error</h3><p>{error}</p></div>;
  if (!summary) return null;
  const getProgressColor = (percent: number) => {
    if (percent < 30) return 'progress-red';
    if (percent < 70) return 'progress-yellow';
    return 'progress-green';
  };
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Migration Dashboard</h1></div>
      <div className="stat-grid">
        <div className="card stat-card">
          <div className="stat-label">Total Phases</div>
          <div className="stat-value">{summary.total_phases}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Completed Phases</div>
          <div className="stat-value">{summary.completed_phases}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Components Migrated</div>
          <div className="stat-value">{summary.migrated_components} / {summary.total_components}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-label">Open Defects</div>
          <div className="stat-value" style={{ color: 'var(--color-danger)' }}>{summary.open_defects}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/defects?priority=p0')}>
          <div className="stat-label">P0/P1 Defects</div>
          <div className="stat-value" style={{ color: 'var(--color-warning)' }}>{summary.p0_defects + summary.p1_defects}</div>
        </div>
      </div>
      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Overall Progress</h3>
        <div className="progress-bar" style={{ height: '16px' }}>
          <div className={`progress-fill ${getProgressColor(summary.overall_progress_percent)}`} style={{ width: `${summary.overall_progress_percent}%` }}></div>
        </div>
        <div style={{ marginTop: '0.5rem', textAlign: 'center', fontWeight: 600 }}>{summary.overall_progress_percent}%</div>
      </div>
      {summary.current_phase_name && (
        <div className="card" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>Current Phase: {summary.current_phase_name}</h3>
          <div className="progress-bar">
            <div className={`progress-fill ${getProgressColor(summary.current_phase_progress || 0)}`} style={{ width: `${summary.current_phase_progress || 0}%` }}></div>
          </div>
          <div style={{ marginTop: '0.5rem', textAlign: 'center', fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>{summary.current_phase_progress}% complete</div>
        </div>
      )}
      <div className="stat-grid" style={{ marginTop: '1.5rem' }}>
        <div className="card stat-card">
          <div className="stat-label">Pending Components</div>
          <div className="stat-value">{summary.pending_components}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">In Progress Components</div>
          <div className="stat-value">{summary.in_progress_components}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Total Defects</div>
          <div className="stat-value">{summary.total_defects}</div>
        </div>
      </div>
    </div>
  );
}