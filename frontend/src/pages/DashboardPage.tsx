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
  const formatCurrency = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="summary-section">
        <h3>Task Overview</h3>
        <div className="stats-grid">
          <div className="stat-card clickable" onClick={() => navigate('/migration-tasks')}>
            <div className="stat-label">Total Tasks</div>
            <div className="stat-value">{summary.total_tasks}</div>
          </div>
          <div className="stat-card clickable" onClick={() => navigate('/migration-tasks?status=pending')}>
            <div className="stat-label">Pending</div>
            <div className="stat-value" style={{ color: 'var(--color-gray)' }}>{summary.tasks_by_status.pending}</div>
          </div>
          <div className="stat-card clickable" onClick={() => navigate('/migration-tasks?status=in_progress')}>
            <div className="stat-label">In Progress</div>
            <div className="stat-value" style={{ color: 'var(--color-primary)' }}>{summary.tasks_by_status.in_progress}</div>
          </div>
          <div className="stat-card clickable" onClick={() => navigate('/migration-tasks?status=completed')}>
            <div className="stat-label">Completed</div>
            <div className="stat-value" style={{ color: 'var(--color-success)' }}>{summary.tasks_by_status.completed}</div>
          </div>
          <div className="stat-card clickable" onClick={() => navigate('/migration-tasks?status=failed')}>
            <div className="stat-label">Failed</div>
            <div className="stat-value" style={{ color: 'var(--color-error)' }}>{summary.tasks_by_status.failed}</div>
          </div>
          <div className="stat-card clickable" onClick={() => navigate('/migration-tasks')}>
            <div className="stat-label">Overdue Tasks</div>
            <div className="stat-value" style={{ color: 'var(--color-error)' }}>{summary.overdue_tasks_count}</div>
          </div>
        </div>
      </div>
      <div className="summary-section">
        <h3>Tasks by Phase</h3>
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Security Hardening</div>
            <div className="stat-value">{summary.tasks_by_phase.security_hardening}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Operational Readiness</div>
            <div className="stat-value">{summary.tasks_by_phase.operational_readiness}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Dependency Decoupling</div>
            <div className="stat-value">{summary.tasks_by_phase.dependency_decoupling}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Production Cutover</div>
            <div className="stat-value">{summary.tasks_by_phase.production_cutover}</div>
          </div>
        </div>
      </div>
      <div className="summary-section">
        <h3>Infrastructure</h3>
        <div className="stats-grid">
          <div className="stat-card clickable" onClick={() => navigate('/infrastructure')}>
            <div className="stat-label">Total Components</div>
            <div className="stat-value">{summary.total_components}</div>
          </div>
          <div className="stat-card clickable" onClick={() => navigate('/infrastructure')}>
            <div className="stat-label">Monthly Cost</div>
            <div className="stat-value">{formatCurrency(summary.total_monthly_cost)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Active</div>
            <div className="stat-value" style={{ color: 'var(--color-success)' }}>{summary.components_by_status.active}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Provisioning</div>
            <div className="stat-value" style={{ color: 'var(--color-primary)' }}>{summary.components_by_status.provisioning}</div>
          </div>
        </div>
      </div>
      <div className="summary-section">
        <h3>Validation Checks</h3>
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Checks</div>
            <div className="stat-value">{summary.validation_summary.total_checks}</div>
          </div>
          <div className="stat-card clickable" onClick={() => navigate('/validation-checks?result=passed')}>
            <div className="stat-label">Passed</div>
            <div className="stat-value" style={{ color: 'var(--color-success)' }}>{summary.validation_summary.passed}</div>
          </div>
          <div className="stat-card clickable" onClick={() => navigate('/validation-checks?result=failed')}>
            <div className="stat-label">Failed</div>
            <div className="stat-value" style={{ color: 'var(--color-error)' }}>{summary.validation_summary.failed}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Warning</div>
            <div className="stat-value" style={{ color: 'var(--color-warning)' }}>{summary.validation_summary.warning}</div>
          </div>
        </div>
      </div>
    </div>
  );
}