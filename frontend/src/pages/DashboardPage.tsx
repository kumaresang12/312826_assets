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
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-value">{summary.total_waves}</div>
          <div className="stat-label">Total Waves</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.waves_completed}</div>
          <div className="stat-label">Waves Completed</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.waves_in_progress}</div>
          <div className="stat-label">Waves In Progress</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.total_components}</div>
          <div className="stat-label">Total Components</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.components_deployed}</div>
          <div className="stat-label">Components Deployed</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.components_in_progress}</div>
          <div className="stat-label">Components In Progress</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.average_code_coverage !== null ? `${summary.average_code_coverage.toFixed(1)}%` : 'N/A'}</div>
          <div className="stat-label">Average Coverage</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.components_meeting_coverage}</div>
          <div className="stat-label">Meeting Coverage Target</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.components_meeting_performance}</div>
          <div className="stat-label">Meeting Performance Target</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: summary.total_security_vulnerabilities > 0 ? 'var(--danger)' : 'var(--success)' }}>
            {summary.total_security_vulnerabilities}
          </div>
          <div className="stat-label">Security Vulnerabilities</div>
        </div>
      </div>
    </div>
  );
}