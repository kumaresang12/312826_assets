import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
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
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="card stat-card">
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{stats.total_applications}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Completed Applications</div>
          <div className="stat-value success">{stats.completed_applications}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{stats.total_components}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Migrated Components</div>
          <div className="stat-value success">{stats.migrated_components}</div>
        </div>
        <div className="card stat-card clickable" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-label">Open Defects</div>
          <div className="stat-value warning">{stats.open_defects}</div>
        </div>
        <div className="card stat-card clickable" onClick={() => navigate('/defects?severity=P0')}>
          <div className="stat-label">P0 Defects</div>
          <div className="stat-value error">{stats.p0_defects}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">P1 Defects</div>
          <div className="stat-value warning">{stats.p1_defects}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Avg Test Coverage</div>
          <div className="stat-value">{stats.avg_test_coverage}%</div>
        </div>
      </div>
      <div className="card stat-card" style={{ marginBottom: '1.5rem' }}>
        <div className="stat-label">Overall Migration Progress</div>
        <div className="stat-value">{stats.overall_progress_percentage}%</div>
        <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
          <div className="progress-fill" style={{ width: `${stats.overall_progress_percentage}%` }} />
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <div className="card" style={{ padding: '1.25rem' }}>
          <div className="stat-label" style={{ marginBottom: '1rem' }}>Applications by Status</div>
          {stats.applications_by_status.map((item) => (
            <div key={item.status} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--color-border)' }}>
              <span style={{ textTransform: 'capitalize' }}>{item.status.replace('_', ' ')}</span>
              <span style={{ fontWeight: 600 }}>{item.count}</span>
            </div>
          ))}
        </div>
        <div className="card" style={{ padding: '1.25rem' }}>
          <div className="stat-label" style={{ marginBottom: '1rem' }}>Defects by Severity</div>
          {stats.defects_by_severity.map((item) => (
            <div key={item.severity} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--color-border)' }}>
              <span>{item.severity}</span>
              <span style={{ fontWeight: 600 }}>{item.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}