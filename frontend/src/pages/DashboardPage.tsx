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
  if (error) return <div className="error-message">{error}</div>;
  if (!summary) return null;
  const progressColor = summary.overall_progress_percent >= 70 ? 'green' : summary.overall_progress_percent >= 40 ? 'yellow' : 'red';
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{summary.total_components}</div>
          <div className="stat-sub">Click to view all</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=migrated')}>
          <div className="stat-label">Migrated</div>
          <div className="stat-value">{summary.migrated_components}</div>
          <div className="stat-sub">{summary.overall_progress_percent.toFixed(1)}% complete</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{summary.in_progress_components}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=pending')}>
          <div className="stat-label">Pending</div>
          <div className="stat-value">{summary.pending_components}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/issues?status=open')}>
          <div className="stat-label">Open Issues</div>
          <div className="stat-value">{summary.open_issues_count}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/issues?severity=p0')}>
          <div className="stat-label">P0 Issues</div>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>{summary.p0_issues_count}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/issues?severity=p1')}>
          <div className="stat-label">P1 Issues</div>
          <div className="stat-value" style={{ color: 'var(--orange)' }}>{summary.p1_issues_count}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/phases?status=in_progress')}>
          <div className="stat-label">Current Phase</div>
          <div className="stat-value" style={{ fontSize: '1.25rem' }}>{summary.current_phase_name || 'None'}</div>
          {summary.current_phase_progress !== null && (
            <div className="stat-sub">{summary.current_phase_progress}% complete</div>
          )}
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Overall Progress</h3>
        <div className="progress-bar" style={{ height: '20px' }}>
          <div className={`progress-fill ${progressColor}`} style={{ width: `${summary.overall_progress_percent}%` }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--gray-600)' }}>
          <span>{summary.overall_progress_percent.toFixed(1)}% Complete</span>
          <span>{summary.migrated_components} / {summary.total_components} Components</span>
        </div>
      </div>
      <div className="stats-grid">
        <div className="card">
          <div className="stat-label">Phases</div>
          <div className="stat-value">{summary.completed_phases} / {summary.total_phases}</div>
          <div className="stat-sub">Completed</div>
        </div>
        <div className="card">
          <div className="stat-label">Estimated Hours</div>
          <div className="stat-value">{summary.total_estimated_hours}</div>
        </div>
        <div className="card">
          <div className="stat-label">Actual Hours</div>
          <div className="stat-value">{summary.total_actual_hours}</div>
        </div>
        <div className="card">
          <div className="stat-label">Avg Test Coverage</div>
          <div className="stat-value">
            {summary.average_test_coverage !== null ? `${summary.average_test_coverage.toFixed(1)}%` : 'N/A'}
          </div>
        </div>
      </div>
    </div>
  );
}