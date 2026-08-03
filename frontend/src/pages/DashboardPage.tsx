import { useState, useEffect } from 'react';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';
export default function DashboardPage() {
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
  const progressColor = summary.overall_progress >= 75 ? 'success' : summary.overall_progress >= 50 ? 'warning' : '';
  const coverageColor = summary.average_test_coverage >= 85 ? 'success' : summary.average_test_coverage >= 50 ? 'warning' : 'danger';
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Phases</div>
          <div className="stat-value">{summary.total_phases}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed Phases</div>
          <div className="stat-value success">{summary.completed_phases}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{summary.total_components}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Migrated Components</div>
          <div className="stat-value success">{summary.migrated_components}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Overall Progress</div>
          <div className={`stat-value ${progressColor}`}>{summary.overall_progress.toFixed(1)}%</div>
          <div className="progress-bar" style={{ marginTop: 8 }}>
            <div className="progress-fill" style={{ width: `${summary.overall_progress}%` }} />
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Test Coverage</div>
          <div className={`stat-value ${coverageColor}`}>{summary.average_test_coverage.toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Open Defects</div>
          <div className={`stat-value ${summary.open_defects > 0 ? 'danger' : ''}`}>{summary.open_defects}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Critical Defects (P0/P1)</div>
          <div className={`stat-value ${(summary.p0_defects + summary.p1_defects) > 0 ? 'danger' : ''}`}>
            {summary.p0_defects} / {summary.p1_defects}
          </div>
        </div>
      </div>
    </div>
  );
}