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

  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  }
  if (error) {
    return <div className="empty-state"><div className="empty-state-text">Error: {error}</div></div>;
  }
  if (!summary) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <h2 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', color: 'var(--text-secondary)' }}>Migration Progress</h2>
      <div className="stats-grid">
        <div className="stat-card primary" onClick={() => navigate('/components')}>
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{summary.total_components}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/components?migration_status=completed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value">{summary.components_completed}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?migration_status=in_progress')} style={{ cursor: 'pointer' }}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value" style={{ color: 'var(--accent-primary)' }}>{summary.components_in_progress}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?migration_status=pending')} style={{ cursor: 'pointer' }}>
          <div className="stat-label">Pending</div>
          <div className="stat-value" style={{ color: 'var(--text-secondary)' }}>{summary.components_pending}</div>
        </div>
      </div>
      <h2 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', color: 'var(--text-secondary)' }}>Test Coverage & Defects</h2>
      <div className="stats-grid">
        <div className="stat-card success">
          <div className="stat-label">Average Coverage</div>
          <div className="stat-value">{summary.average_coverage.toFixed(1)}%</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects')} style={{ cursor: 'pointer' }}>
          <div className="stat-label">Total Defects</div>
          <div className="stat-value">{summary.total_defects}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-label">Open Defects</div>
          <div className="stat-value">{summary.open_defects}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/defects?severity=critical')}>
          <div className="stat-label">Critical Defects</div>
          <div className="stat-value">{summary.critical_defects}</div>
        </div>
      </div>
      <div className="stats-grid" style={{ marginTop: '0' }}>
        <div className="stat-card success">
          <div className="stat-label">Resolved Defects</div>
          <div className="stat-value">{summary.resolved_defects}</div>
        </div>
      </div>
    </div>
  );
}