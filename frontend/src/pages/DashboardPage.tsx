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
  if (error) return <div className="error">{error}</div>;
  if (!summary) return null;
  const scoreClass = (score: number | null) => {
    if (score === null) return '';
    if (score >= 90) return 'score-good';
    if (score >= 70) return 'score-ok';
    return 'score-bad';
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/routes')}>
          <div className="stat-label">Total Routes</div>
          <div className="stat-value">{summary.total_routes}</div>
          <div className="stat-sub">{summary.migration_progress_percent.toFixed(1)}% migrated</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/routes?status=deployed')}>
          <div className="stat-label">Routes Deployed</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>{summary.routes_deployed}</div>
          <div className="stat-sub">Successfully migrated</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/routes?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value" style={{ color: 'var(--warning)' }}>{summary.routes_in_progress}</div>
          <div className="stat-sub">Currently being migrated</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/team')}>
          <div className="stat-label">Team Members</div>
          <div className="stat-value">{summary.total_team_members}</div>
          <div className="stat-sub">{summary.team_proficiency_percent.toFixed(1)}% at target</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/incidents?status=open')}>
          <div className="stat-label">Open Incidents</div>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>{summary.open_incidents}</div>
          <div className="stat-sub">Require attention</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/incidents?severity=p0')}>
          <div className="stat-label">P0/P1 Incidents</div>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>{summary.p0_p1_incidents}</div>
          <div className="stat-sub">Critical issues</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="card">
          <div className="stat-label">Current Wave</div>
          <div className="stat-value">{summary.current_wave.replace('_', ' ').toUpperCase()}</div>
        </div>
        <div className="card">
          <div className="stat-label">Avg Training Hours</div>
          <div className="stat-value">{summary.avg_training_hours.toFixed(1)}h</div>
        </div>
        <div className="card">
          <div className="stat-label">Avg Lighthouse Score</div>
          <div className={`stat-value ${scoreClass(summary.avg_lighthouse_score)}`}>
            {summary.avg_lighthouse_score !== null ? summary.avg_lighthouse_score.toFixed(0) : '-'}
          </div>
        </div>
        <div className="card">
          <div className="stat-label">Avg Test Coverage</div>
          <div className={`stat-value ${scoreClass(summary.avg_test_coverage)}`}>
            {summary.avg_test_coverage !== null ? `${summary.avg_test_coverage.toFixed(1)}%` : '-'}
          </div>
        </div>
      </div>
    </div>
  );
}