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
  const formatCurrency = (val: number) => `$${val.toLocaleString()}`;
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Overall Progress</div>
          <div className="stat-value primary">{summary.overall_progress_percent}%</div>
          <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
            <div className="progress-fill" style={{ width: `${summary.overall_progress_percent}%` }} />
          </div>
        </div>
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
          <div className="stat-label">Total Budget</div>
          <div className="stat-value">{formatCurrency(summary.total_budget)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Budget Spent</div>
          <div className="stat-value warning">{formatCurrency(summary.budget_spent)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Risks</div>
          <div className="stat-value">{summary.active_risks}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Critical Risks</div>
          <div className="stat-value danger">{summary.critical_risks}</div>
        </div>
      </div>
    </div>
  );
}