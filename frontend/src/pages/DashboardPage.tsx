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
  const formatCoverage = (val: number | null) => {
    if (val === null) return 'N/A';
    const cls = val >= 80 ? 'coverage-good' : val >= 60 ? 'coverage-medium' : 'coverage-poor';
    return <span className={cls}>{val.toFixed(1)}%</span>;
  };
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="card card-clickable stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-value">{summary.total_applications}</div>
          <div className="stat-label">Total Applications</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">{summary.completed_applications}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">{summary.in_progress_applications}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">{summary.overall_progress_percentage.toFixed(1)}%</div>
          <div className="stat-label">Overall Progress</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="card card-clickable stat-card" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-value" style={{ color: 'var(--warning)' }}>{summary.open_defects}</div>
          <div className="stat-label">Open Defects</div>
        </div>
        <div className="card card-clickable stat-card" onClick={() => navigate('/defects?priority=p0_critical')}>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>{summary.critical_defects}</div>
          <div className="stat-label">Critical Defects</div>
        </div>
        <div className="card card-clickable stat-card" onClick={() => navigate('/quality-gates?status=passed')}>
          <div className="stat-value" style={{ color: 'var(--success)' }}>{summary.passed_quality_gates}/{summary.total_quality_gates}</div>
          <div className="stat-label">Passed Gates</div>
        </div>
      </div>
      <h2 style={{ marginBottom: '1rem', marginTop: '1rem' }}>Test Coverage Averages</h2>
      <div className="stats-grid">
        <div className="card stat-card">
          <div className="stat-value">{formatCoverage(summary.avg_unit_test_coverage)}</div>
          <div className="stat-label">Unit Tests</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">{formatCoverage(summary.avg_integration_test_coverage)}</div>
          <div className="stat-label">Integration Tests</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">{formatCoverage(summary.avg_e2e_test_coverage)}</div>
          <div className="stat-label">E2E Tests</div>
        </div>
      </div>
    </div>
  );
}