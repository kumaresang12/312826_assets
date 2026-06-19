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

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'Not scheduled';
    return new Date(dateStr).toLocaleString();
  };

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state">Error: {error}</div>;
  if (!summary) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadSummary}>🔄 Refresh</button>
      </div>

      <div className="stats-grid">
        <div className="stat-card success">
          <div className="stat-label">Overall Readiness</div>
          <div className="stat-value">{summary.overall_readiness_percent?.toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Next Cutover</div>
          <div className="stat-value" style={{ fontSize: '1rem' }}>{formatDate(summary.next_scheduled_cutover)}</div>
        </div>
      </div>

      <div className="stats-grid">
        <div className="card card-clickable" onClick={() => navigate('/validation-runs')}>
          <div className="card-header">
            <h3 className="card-title">Validation Runs</h3>
          </div>
          <div className="stats-grid" style={{ marginBottom: 0 }}>
            <div>
              <div className="stat-label">Total</div>
              <div className="stat-value">{summary.total_validation_runs}</div>
            </div>
            <div>
              <div className="stat-label">Passed</div>
              <div className="stat-value" style={{ color: 'var(--color-success)' }}>{summary.passed_validations}</div>
            </div>
            <div>
              <div className="stat-label">Failed</div>
              <div className="stat-value" style={{ color: 'var(--color-danger)' }}>{summary.failed_validations}</div>
            </div>
            <div>
              <div className="stat-label">Running</div>
              <div className="stat-value" style={{ color: 'var(--color-primary)' }}>{summary.running_validations}</div>
            </div>
          </div>
        </div>

        <div className="card card-clickable" onClick={() => navigate('/performance-tests')}>
          <div className="card-header">
            <h3 className="card-title">Performance Tests</h3>
          </div>
          <div className="stats-grid" style={{ marginBottom: 0 }}>
            <div>
              <div className="stat-label">Total</div>
              <div className="stat-value">{summary.total_performance_tests}</div>
            </div>
            <div>
              <div className="stat-label">Targets Met</div>
              <div className="stat-value" style={{ color: 'var(--color-success)' }}>{summary.tests_meeting_targets}</div>
            </div>
            <div>
              <div className="stat-label">Latest P99</div>
              <div className="stat-value">{summary.latest_p99_latency_ms?.toFixed(0) ?? '-'} ms</div>
            </div>
            <div>
              <div className="stat-label">Latest RPS</div>
              <div className="stat-value">{summary.latest_throughput_rps?.toFixed(0) ?? '-'}</div>
            </div>
          </div>
        </div>

        <div className="card card-clickable" onClick={() => navigate('/cutover-events')}>
          <div className="card-header">
            <h3 className="card-title">Cutover Events</h3>
          </div>
          <div className="stats-grid" style={{ marginBottom: 0 }}>
            <div>
              <div className="stat-label">Total</div>
              <div className="stat-value">{summary.total_cutover_events}</div>
            </div>
            <div>
              <div className="stat-label">Completed</div>
              <div className="stat-value" style={{ color: 'var(--color-success)' }}>{summary.completed_cutovers}</div>
            </div>
            <div>
              <div className="stat-label">Rollbacks</div>
              <div className="stat-value" style={{ color: 'var(--color-warning)' }}>{summary.rollbacks_count}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}