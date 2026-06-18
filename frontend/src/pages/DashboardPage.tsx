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
  if (error) return <div className="empty-state"><div className="empty-state-title">Error</div><p>{error}</p></div>;
  if (!summary) return null;
  const statusColors: Record<string, string> = { pending: 'gray', in_progress: 'blue', migrated: 'green', validated: 'purple', failed: 'red' };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-value">{summary.total_applications}</div>
          <div className="stat-label">Total Applications</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/migrations?status=in_progress')}>
          <div className="stat-value">{summary.active_migrations}</div>
          <div className="stat-label">Active Migrations</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/validations?result=pass')}>
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{summary.validations_passed}</div>
          <div className="stat-label">Validations Passed</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/validations?result=fail')}>
          <div className="stat-value" style={{ color: 'var(--color-danger)' }}>{summary.validations_failed}</div>
          <div className="stat-label">Validations Failed</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{summary.total_data_size_gb.toFixed(1)} GB</div>
          <div className="stat-label">Total Data Size</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.data_migrated_gb.toFixed(1)} GB</div>
          <div className="stat-label">Data Migrated</div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <span>Applications by Status</span>
          <button className="link-btn" onClick={() => navigate('/applications')}>View All →</button>
        </div>
        <div className="card-body">
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            {Object.entries(summary.applications_by_status).map(([status, count]) => (
              <div
                key={status}
                className="stat-card"
                style={{ flex: '1', minWidth: '120px', cursor: 'pointer' }}
                onClick={() => navigate(`/applications?status=${status}`)}
              >
                <div className="stat-value" style={{ fontSize: '1.5rem' }}>{count}</div>
                <span className={`pill pill-${statusColors[status] || 'gray'}`}>{status.replace('_', ' ')}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <span>Applications by Tier</span>
        </div>
        <div className="card-body">
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            {Object.entries(summary.applications_by_tier).map(([tier, count]) => {
              const tierNum = tier.replace('tier_', '');
              const tierClass = tierNum === '1' ? 'tier-1' : ['2', '3'].includes(tierNum) ? 'tier-2' : 'tier-4';
              return (
                <div
                  key={tier}
                  className="stat-card"
                  style={{ flex: '1', minWidth: '100px', cursor: 'pointer' }}
                  onClick={() => navigate(`/applications?tier=${tierNum}`)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span className={`tier-badge ${tierClass}`}>{tierNum}</span>
                    <div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{count}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Tier {tierNum}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}