import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';
export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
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
      <div className="page-header"><h1 className="page-title">Migration Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Modules</div>
          <div className="stat-value">{summary.total_modules}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending</div>
          <div className="stat-value" style={{ color: 'var(--gray)' }}>{summary.modules_pending}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">In Progress</div>
          <div className="stat-value blue">{summary.modules_in_progress}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Migrated</div>
          <div className="stat-value yellow">{summary.modules_migrated}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Validated</div>
          <div className="stat-value green">{summary.modules_validated}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Overall Progress</div>
          <div className="stat-value blue">{summary.overall_progress.toFixed(1)}%</div>
          <div className="progress-bar" style={{ marginTop: 8 }}>
            <div className="progress-fill" style={{ width: `${summary.overall_progress}%` }} />
          </div>
        </div>
      </div>
      <h2 className="section-title">Quality Metrics</h2>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Avg Smart Pointer Adoption</div>
          <div className="stat-value">{summary.avg_smart_pointer_adoption.toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg STL Adoption</div>
          <div className="stat-value">{summary.avg_stl_adoption.toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Test Coverage</div>
          <div className="stat-value">{summary.avg_test_coverage.toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Quality Checks Passed</div>
          <div className="stat-value green">{summary.recent_quality_checks_passed}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Quality Checks Failed</div>
          <div className="stat-value red">{summary.recent_quality_checks_failed}</div>
        </div>
      </div>
      <h2 className="section-title">Issues</h2>
      <div className="stats-grid">
        <div className="stat-card clickable" onClick={() => navigate('/issues?status=open')}>
          <div className="stat-label">Open Issues</div>
          <div className="stat-value red">{summary.open_issues}</div>
        </div>
        <div className="stat-card clickable" onClick={() => navigate('/issues?severity=critical')}>
          <div className="stat-label">Critical Issues</div>
          <div className="stat-value red">{summary.critical_issues}</div>
        </div>
      </div>
    </div>
  );
}