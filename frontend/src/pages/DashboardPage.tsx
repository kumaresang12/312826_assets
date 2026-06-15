import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_recent_activity } from '../api-client';
import type { DashboardStatsResponse, ActivityItemResponse, Period } from '../types';
import { PERIOD_OPTIONS } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [activity, setActivity] = useState<ActivityItemResponse[]>([]);
  const [period, setPeriod] = useState<Period>('week');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [s, a] = await Promise.all([get_dashboard_stats(period), get_recent_activity(10)]);
      setStats(s);
      setActivity(a.items);
      setError(null);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [period]);
  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${(ms / 60000).toFixed(1)}m`;
  };
  const getActivityIcon = (status: string) => {
    if (status === 'success') return 'success';
    if (status === 'failure') return 'failure';
    return 'warning';
  };
  const handleActivityClick = (item: ActivityItemResponse) => {
    const routes: Record<string, string> = { document: '/documents', pipeline: '/pipelines', workflow: '/workflows', execution: '/executions', integration: '/integrations' };
    const base = routes[item.entity_type] || '/';
    navigate(`${base}/${item.entity_id}`);
  };
  const formatTime = (ts: string) => {
    const d = new Date(ts);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    if (diff < 60000) return 'just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return d.toLocaleDateString();
  };
  if (error) return <div className="card"><p style={{ color: 'var(--error)' }}>Error: {error}</p><button className="btn btn-primary" onClick={loadData}>Retry</button></div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1>Dashboard</h1>
            <p>Overview of your document processing pipeline</p>
          </div>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <select className="input select" style={{ width: 'auto' }} value={period} onChange={e => setPeriod(e.target.value as Period)}>
              {PERIOD_OPTIONS.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
            </select>
            <button className="btn btn-secondary" onClick={loadData} disabled={loading}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
              Refresh
            </button>
          </div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card blue" onClick={() => navigate('/documents?status=extracted')}>
          <div className="stat-icon"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg></div>
          <div className="stat-value">{loading ? '...' : stats?.documents_processed ?? 0}</div>
          <div className="stat-label">Documents Processed</div>
        </div>
        <div className="stat-card yellow" onClick={() => navigate('/documents?status=pending')}>
          <div className="stat-icon"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg></div>
          <div className="stat-value">{loading ? '...' : stats?.documents_pending ?? 0}</div>
          <div className="stat-label">Pending</div>
        </div>
        <div className="stat-card red" onClick={() => navigate('/documents?status=failed')}>
          <div className="stat-icon"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6"/><path d="M9 9l6 6"/></svg></div>
          <div className="stat-value">{loading ? '...' : stats?.documents_failed ?? 0}</div>
          <div className="stat-label">Failed</div>
        </div>
        <div className="stat-card green" onClick={() => navigate('/pipelines?status=active')}>
          <div className="stat-icon"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg></div>
          <div className="stat-value">{loading ? '...' : stats?.active_pipelines ?? 0}</div>
          <div className="stat-label">Active Pipelines</div>
        </div>
        <div className="stat-card purple" onClick={() => navigate('/executions')}>
          <div className="stat-icon"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="5 3 19 12 5 21 5 3"/></svg></div>
          <div className="stat-value">{loading ? '...' : stats?.total_executions ?? 0}</div>
          <div className="stat-label">Total Executions</div>
        </div>
        <div className="stat-card blue" onClick={() => navigate('/workflows?status=active')}>
          <div className="stat-icon"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4"/></svg></div>
          <div className="stat-value">{loading ? '...' : stats?.active_workflows ?? 0}</div>
          <div className="stat-label">Active Workflows</div>
        </div>
        <div className="stat-card green" onClick={() => navigate('/agents')}>
          <div className="stat-icon"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2a10 10 0 1 0 10 10H12V2z"/></svg></div>
          <div className="stat-value">{loading ? '...' : stats?.active_agents ?? 0}</div>
          <div className="stat-label">Active Agents</div>
        </div>
        <div className="stat-card yellow">
          <div className="stat-icon"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg></div>
          <div className="stat-value">{loading ? '...' : formatDuration(stats?.average_processing_time_ms ?? 0)}</div>
          <div className="stat-label">Avg Processing Time</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Quick Actions</h3>
          </div>
          <div className="quick-actions">
            <button className="btn btn-primary" onClick={() => navigate('/documents')}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              Upload Document
            </button>
            <button className="btn btn-secondary" onClick={() => navigate('/pipelines')}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
              Create Pipeline
            </button>
            <button className="btn btn-secondary" onClick={() => navigate('/workflows')}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
              New Workflow
            </button>
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Documents by Type</h3>
          </div>
          {stats?.documents_by_type && Object.entries(stats.documents_by_type).length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {Object.entries(stats.documents_by_type).map(([type, count]) => (
                <div key={type} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)' }}>
                  <span style={{ textTransform: 'capitalize' }}>{type}</span>
                  <span style={{ fontWeight: 600 }}>{count}</span>
                </div>
              ))}
            </div>
          ) : <p style={{ color: 'var(--text-muted)' }}>No documents yet</p>}
        </div>
      </div>
      <div className="card" style={{ marginTop: '24px' }}>
        <div className="card-header">
          <h3 className="card-title">Recent Activity</h3>
        </div>
        {activity.length > 0 ? (
          <div className="activity-list">
            {activity.map(item => (
              <div key={item.id} className="activity-item" onClick={() => handleActivityClick(item)}>
                <div className={`activity-icon ${getActivityIcon(item.status)}`}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    {item.status === 'success' && <><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></>}
                    {item.status === 'failure' && <><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6"/><path d="M9 9l6 6"/></>}
                    {item.status === 'warning' && <><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/></>}
                  </svg>
                </div>
                <div className="activity-content">
                  <div className="activity-title">{item.entity_name}</div>
                  <div className="activity-message">{item.message}</div>
                </div>
                <div className="activity-time">{formatTime(item.occurred_at)}</div>
              </div>
            ))}
          </div>
        ) : <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '24px' }}>No recent activity</p>}
      </div>
    </div>
  );
}