import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_metrics, get_recent_requests } from '../api-client';
import type { DashboardMetrics, RequestSummary } from '../types';

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [recent, setRecent] = useState<RequestSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const loadData = async () => {
    setLoading(true);
    try {
      const [m, r] = await Promise.all([get_dashboard_metrics(), get_recent_requests({ limit: 5 })]);
      setMetrics(m);
      setRecent(r.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, []);
  const formatTime = (hours: number) => hours < 24 ? `${hours.toFixed(1)}h` : `${(hours / 24).toFixed(1)}d`;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-ghost" onClick={loadData}>
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            Refresh
          </button>
          <button className="btn btn-primary" onClick={() => navigate('/requests/new')}>New Request</button>
        </div>
      </div>
      {error && <div className="toast error">{error}</div>}
      {loading ? (
        <div className="stats-grid">
          {[1,2,3,4].map(i => <div key={i} className="stat-card"><div className="skeleton" style={{ height: 60 }} /></div>)}
        </div>
      ) : metrics && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Total Requests</div>
              <div className="stat-value">{metrics.total_requests}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Open Requests</div>
              <div className="stat-value">{metrics.open_requests}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Resolved</div>
              <div className="stat-value">{metrics.resolved_requests}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Avg Resolution Time</div>
              <div className="stat-value">{formatTime(metrics.avg_resolution_time_hours)}</div>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Status Distribution</h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {metrics.status_distribution.map(item => (
                  <div key={item.status} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span className={`badge status-${item.status}`}>{item.status.replace('_', ' ')}</span>
                    <div style={{ flex: 1, height: 8, background: 'var(--gray-200)', borderRadius: 4 }}>
                      <div style={{ width: `${(item.count / metrics.total_requests) * 100}%`, height: '100%', background: 'var(--primary)', borderRadius: 4 }} />
                    </div>
                    <span style={{ fontSize: 14, fontWeight: 500 }}>{item.count}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Recent Requests</h3>
                <button className="btn btn-ghost btn-sm" onClick={() => navigate('/requests')}>View All</button>
              </div>
              {recent.length === 0 ? (
                <p style={{ color: 'var(--gray-500)', fontSize: 14 }}>No recent requests</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {recent.map(req => (
                    <div key={req.id} onClick={() => navigate(`/requests/${req.id}`)} style={{ padding: 12, background: 'var(--gray-50)', borderRadius: 'var(--radius)', cursor: 'pointer' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontWeight: 500 }}>{req.ticket_id}</span>
                        <span className={`badge priority-${req.priority}`}>{req.priority}</span>
                      </div>
                      <p style={{ fontSize: 14, color: 'var(--gray-600)', marginBottom: 4 }}>{req.title}</p>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--gray-500)' }}>
                        <span className={`badge status-${req.status}`}>{req.status.replace('_', ' ')}</span>
                        <span>{new Date(req.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}