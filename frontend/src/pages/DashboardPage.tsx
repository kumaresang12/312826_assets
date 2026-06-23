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
  const formatCurrency = (val?: number) => {
    if (val === undefined || val === null) return '$0';
    return '$' + val.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  };
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!summary) return null;
  const savingsPercent = summary.total_licensing_cost_target > 0
    ? Math.round((summary.total_savings_realized / summary.total_licensing_cost_target) * 100)
    : 0;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Services</div>
          <div className="stat-value">{summary.total_services}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Target Savings</div>
          <div className="stat-value">{formatCurrency(summary.total_licensing_cost_target)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Realized Savings ({savingsPercent}%)</div>
          <div className="stat-value success">{formatCurrency(summary.total_savings_realized)}</div>
        </div>
        <div className="stat-card clickable" onClick={() => navigate('/incidents?status=open')}>
          <div className="stat-label">Open Incidents</div>
          <div className={`stat-value ${summary.open_incidents_count > 0 ? 'warning' : ''}`}>
            {summary.open_incidents_count}
          </div>
        </div>
        <div className="stat-card clickable" onClick={() => navigate('/incidents?severity=critical')}>
          <div className="stat-label">Critical Incidents</div>
          <div className={`stat-value ${summary.critical_incidents_count > 0 ? 'danger' : ''}`}>
            {summary.critical_incidents_count}
          </div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ marginBottom: '1rem', fontSize: '1rem', fontWeight: 600 }}>Services by Status</h3>
        <div className="status-breakdown">
          <div className="status-item">
            <span className="status-count">{summary.services_by_status.pending}</span>
            <span className="status-name">Pending</span>
          </div>
          <div className="status-item">
            <span className="status-count">{summary.services_by_status.in_progress}</span>
            <span className="status-name">In Progress</span>
          </div>
          <div className="status-item">
            <span className="status-count">{summary.services_by_status.parallel_running}</span>
            <span className="status-name">Parallel Running</span>
          </div>
          <div className="status-item">
            <span className="status-count">{summary.services_by_status.cutover}</span>
            <span className="status-name">Cutover</span>
          </div>
          <div className="status-item">
            <span className="status-count">{summary.services_by_status.completed}</span>
            <span className="status-name">Completed</span>
          </div>
          <div className="status-item">
            <span className="status-count">{summary.services_by_status.rolled_back}</span>
            <span className="status-name">Rolled Back</span>
          </div>
        </div>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '1rem', fontSize: '1rem', fontWeight: 600 }}>Validations This Week</h3>
        <div style={{ display: 'flex', gap: '2rem' }}>
          <div>
            <span style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--success)' }}>
              {summary.validations_passed_this_week}
            </span>
            <span style={{ marginLeft: '0.5rem', color: 'var(--text-secondary)' }}>Passed</span>
          </div>
          <div>
            <span style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--danger)' }}>
              {summary.validations_failed_this_week}
            </span>
            <span style={{ marginLeft: '0.5rem', color: 'var(--text-secondary)' }}>Failed</span>
          </div>
        </div>
      </div>
    </div>
  );
}