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

  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!summary) return null;

  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/modules')}>
          <div className="stat-label">Total Modules</div>
          <div className="stat-value">{summary.total_modules}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/modules?status=completed')}>
          <div className="stat-label">Completed Modules</div>
          <div className="stat-value success">{summary.completed_modules}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/modules?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{summary.in_progress_modules}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Overall Progress</div>
          <div className="stat-value">{summary.overall_progress_percent.toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{summary.total_components}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Migrated Components</div>
          <div className="stat-value success">{summary.migrated_components}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-label">Open Defects</div>
          <div className="stat-value warning">{summary.open_defects}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?priority=p0')}>
          <div className="stat-label">Critical Defects (P0)</div>
          <div className="stat-value danger">{summary.critical_defects}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Unit Test Coverage</div>
          <div className={`stat-value ${summary.avg_unit_test_coverage >= 80 ? 'success' : 'warning'}`}>
            {summary.avg_unit_test_coverage.toFixed(1)}%
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Lighthouse Score</div>
          <div className={`stat-value ${summary.avg_lighthouse_score >= 90 ? 'success' : 'warning'}`}>
            {summary.avg_lighthouse_score}
          </div>
        </div>
      </div>
    </div>
  );
}