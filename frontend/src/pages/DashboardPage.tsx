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
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Migration Dashboard</h1>
        </div>
        <div className="stats-grid">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="stat-card no-click">
              <div className="loading-skeleton" style={{ width: '60%', marginBottom: '0.5rem' }}></div>
              <div className="loading-skeleton" style={{ width: '40%', height: '2rem' }}></div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Migration Dashboard</h1>
        </div>
        <div className="card card-body" style={{ color: 'var(--color-danger)' }}>Error: {error}</div>
      </div>
    );
  }
  if (!summary) return null;
  const progressPercent = summary.migration_progress_percent || 0;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card no-click">
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{summary.total_components}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=pending')}>
          <div className="stat-label">Pending</div>
          <div className="stat-value" style={{ color: 'var(--color-gray)' }}>{summary.pending_count}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value info">{summary.in_progress_count}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=migrated')}>
          <div className="stat-label">Migrated</div>
          <div className="stat-value warning">{summary.migrated_count}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=verified')}>
          <div className="stat-label">Verified</div>
          <div className="stat-value success">{summary.verified_count}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-label">Memory Leaks</div>
          <div className="stat-value danger">{summary.components_with_memory_leaks}</div>
        </div>
      </div>
      <div className="card card-body" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
          <span style={{ fontWeight: 500 }}>Migration Progress</span>
          <span style={{ fontWeight: 600, color: 'var(--color-primary)' }}>{progressPercent.toFixed(1)}%</span>
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${progressPercent}%` }}></div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card no-click">
          <div className="stat-label">Total Bundles</div>
          <div className="stat-value">{summary.total_bundles}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/bundles?status=active')}>
          <div className="stat-label">Active Bundles</div>
          <div className="stat-value info">{summary.active_bundles}</div>
        </div>
        <div className="stat-card no-click">
          <div className="stat-label">Completed Bundles</div>
          <div className="stat-value success">{summary.completed_bundles}</div>
        </div>
        <div className="stat-card no-click">
          <div className="stat-label">Orphaned Listeners</div>
          <div className="stat-value warning">{summary.total_orphaned_listeners}</div>
        </div>
      </div>
    </div>
  );
}