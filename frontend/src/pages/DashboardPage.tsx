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
  useEffect(() => { loadSummary(); }, []);
  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / 60000);
    if (diff < 1) return 'Just now';
    if (diff < 60) return `${diff} minutes ago`;
    if (diff < 1440) return `${Math.floor(diff / 60)} hours ago`;
    return date.toLocaleDateString();
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="refresh-btn" onClick={loadSummary} title="Refresh">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
        </button>
      </div>
      {error && <div className="toast error">{error}</div>}
      {loading ? (
        <div className="stats-grid">
          {[1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div key={i} className="skeleton skeleton-card" />
          ))}
        </div>
      ) : summary ? (
        <>
          <div className="stats-grid">
            <div className="stat-card" onClick={() => navigate('/sync-jobs')}>
              <div className="stat-card-label">Total Sync Jobs</div>
              <div className="stat-card-value">{summary.total_sync_jobs}</div>
            </div>
            <div className="stat-card" onClick={() => navigate('/sync-jobs?status=RUNNING')}>
              <div className="stat-card-label">Running Jobs</div>
              <div className="stat-card-value primary">{summary.running_jobs}</div>
            </div>
            <div className="stat-card" onClick={() => navigate('/sync-jobs?status=FAILED')}>
              <div className="stat-card-label">Failed Jobs Today</div>
              <div className="stat-card-value danger">{summary.failed_jobs_today}</div>
            </div>
            <div className="stat-card" onClick={() => navigate('/exceptions?status=OPEN')}>
              <div className="stat-card-label">Open Exceptions</div>
              <div className="stat-card-value warning">{summary.open_exceptions}</div>
            </div>
            <div className="stat-card" onClick={() => navigate('/exceptions?severity=CRITICAL&status=OPEN')}>
              <div className="stat-card-label">Critical Exceptions</div>
              <div className="stat-card-value danger">{summary.critical_exceptions}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-label">Resolved Today</div>
              <div className="stat-card-value success">{summary.exceptions_resolved_today}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-label">Records Synced Today</div>
              <div className="stat-card-value">{summary.records_synced_today.toLocaleString()}</div>
            </div>
          </div>
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
            Last updated: {formatTime(summary.last_updated_at)}
          </p>
        </>
      ) : null}
    </div>
  );
}