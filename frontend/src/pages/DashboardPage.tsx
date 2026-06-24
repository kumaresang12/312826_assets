import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadSummary = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_dashboard_summary();
      setSummary(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadSummary();
  }, []);
  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }
  if (error) {
    return <div className="error-message">{error}</div>;
  }
  if (!summary) return null;
  const coverageClass = summary.average_test_coverage >= 95 ? 'green' : summary.average_test_coverage >= 80 ? 'yellow' : 'red';
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadSummary}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card card-clickable" onClick={() => navigate('/waves')}>
          <div className="stat-label">Migration Waves</div>
          <div className="stat-value">{summary.waves_completed}/{summary.total_waves}</div>
          <div className="stat-sub">Completed • {summary.waves_in_progress} in progress</div>
        </div>
        <div className="stat-card card-clickable" onClick={() => navigate('/components')}>
          <div className="stat-label">Components</div>
          <div className="stat-value">{summary.components_completed}/{summary.total_components}</div>
          <div className="stat-sub">
            {summary.components_in_progress} in progress • {summary.components_failed} failed
          </div>
        </div>
        <div className="stat-card card-clickable" onClick={() => navigate('/quality-gates')}>
          <div className="stat-label">Quality Gates</div>
          <div className="stat-value">{summary.quality_gates_passed}/{summary.total_quality_gates}</div>
          <div className="stat-sub">
            {summary.quality_gates_failed} failed • {summary.quality_gates_pending} pending
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Average Test Coverage</div>
          <div className="stat-value">{summary.average_test_coverage.toFixed(1)}%</div>
          <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
            <div className={`progress-fill ${coverageClass}`} style={{ width: `${summary.average_test_coverage}%` }}></div>
          </div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="card">
          <h3 style={{ marginBottom: '1rem', color: 'var(--gray-700)' }}>Wave Progress</h3>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span className="pill pill-gray">Not Started: {summary.total_waves - summary.waves_completed - summary.waves_in_progress}</span>
            <span className="pill pill-blue">In Progress: {summary.waves_in_progress}</span>
            <span className="pill pill-green">Completed: {summary.waves_completed}</span>
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '1rem', color: 'var(--gray-700)' }}>Component Status</h3>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span className="pill pill-gray">Pending: {summary.total_components - summary.components_completed - summary.components_in_progress - summary.components_failed}</span>
            <span className="pill pill-blue">In Progress: {summary.components_in_progress}</span>
            <span className="pill pill-green">Completed: {summary.components_completed}</span>
            <span className="pill pill-red">Failed: {summary.components_failed}</span>
          </div>
        </div>
      </div>
    </div>
  );
}