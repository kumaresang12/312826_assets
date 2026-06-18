import { useState, useEffect } from 'react';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';
export default function SummaryPage() {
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
        <h1 className="page-title">Summary</h1>
        <div className="card card-body">
          <div className="loading-skeleton" style={{ width: '100%', height: '200px' }}></div>
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div>
        <h1 className="page-title">Summary</h1>
        <div className="card card-body" style={{ color: 'var(--color-danger)' }}>Error: {error}</div>
      </div>
    );
  }
  if (!summary) return null;
  return (
    <div>
      <h1 className="page-title">Migration Summary</h1>
      <div className="card card-body">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Total Components</div>
            <div className="detail-value">{summary.total_components}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Migration Progress</div>
            <div className="detail-value">{summary.migration_progress_percent.toFixed(1)}%</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Pending</div>
            <div className="detail-value">{summary.pending_count}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">In Progress</div>
            <div className="detail-value">{summary.in_progress_count}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Migrated</div>
            <div className="detail-value">{summary.migrated_count}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Verified</div>
            <div className="detail-value">{summary.verified_count}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Memory Leak Issues</div>
            <div className="detail-value">{summary.components_with_memory_leaks}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Orphaned Listeners</div>
            <div className="detail-value">{summary.total_orphaned_listeners}</div>
          </div>
        </div>
      </div>
    </div>
  );
}