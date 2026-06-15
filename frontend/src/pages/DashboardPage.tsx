import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_dashboard_activity, get_dashboard_performance } from '../api-client';
import type { DashboardStatsResponse, ActivityItem, PerformanceMetricsResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [performance, setPerformance] = useState<PerformanceMetricsResponse | null>(null);
  const [timeRange, setTimeRange] = useState('24h');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [s, a, p] = await Promise.all([get_dashboard_stats(), get_dashboard_activity(10), get_dashboard_performance(timeRange)]);
      setStats(s);
      setActivity(a.items);
      setPerformance(p);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [timeRange]);
  const formatTime = (ts: string) => new Date(ts).toLocaleString();
  const getActivityIcon = (type: string) => {
    if (type.includes('completed')) return 'green';
    if (type.includes('failed') || type.includes('error')) return 'red';
    return 'blue';
  };
  const navigateToEntity = (entityType: string, entityId: string) => {
    const routes: Record<string, string> = { agent: '/agents', pipeline: '/pipelines', execution: '/executions', data_source: '/data-sources', analysis: '/analyses', workflow: '/workflows', message: '/messages', insight: '/insights' };
    navigate(`${routes[entityType] || '/'}/${entityId}`);
  };
  if (loading) return <div className="page-content"><div className="skeleton skeleton-title" /><div className="stats-grid">{[...Array(6)].map((_, i) => <div key={i} className="skeleton" style={{ height: 140 }} />)}</div></div>;
  if (error) return <div className="page-content"><div className="card"><div className="card-body" style={{ color: 'var(--accent-red)' }}>Error: {error}</div></div></div>;
  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">System overview and recent activity</p>
        </div>
        <button className="btn btn-secondary" onClick={loadData}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
          Refresh
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/agents')}>
          <div className="stat-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/></svg></div>
          <div className="stat-value">{stats?.total_agents || 0}</div>
          <div className="stat-label">Total Agents</div>
          <div className="stat-change positive">↑ {stats?.active_agents || 0} active</div>
        </div>
        <div className="stat-card green" onClick={() => navigate('/pipelines?status=active')}>
          <div className="stat-icon" style={{ background: 'rgba(16,185,129,0.15)' }}><svg viewBox="0 0 24 24" fill="none" stroke="var(--accent-green)" strokeWidth="2"><line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></svg></div>
          <div className="stat-value">{stats?.active_pipelines || 0}</div>
          <div className="stat-label">Active Pipelines</div>
          <div className="stat-change positive">{stats?.total_pipelines || 0} total</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/executions?status=running')}>
          <div className="stat-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="5 3 19 12 5 21 5 3"/></svg></div>
          <div className="stat-value">{stats?.running_executions || 0}</div>
          <div className="stat-label">Running Executions</div>
          <div className="stat-change positive">{stats?.completed_today || 0} completed today</div>
        </div>
        <div className="stat-card green" onClick={() => navigate('/data-sources')}>
          <div className="stat-icon" style={{ background: 'rgba(16,185,129,0.15)' }}><svg viewBox="0 0 24 24" fill="none" stroke="var(--accent-green)" strokeWidth="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg></div>
          <div className="stat-value">{stats?.connected_data_sources || 0}</div>
          <div className="stat-label">Connected Sources</div>
          <div className="stat-change">{stats?.total_data_sources || 0} total</div>
        </div>
        <div className="stat-card yellow" onClick={() => navigate('/insights?status=new')}>
          <div className="stat-icon" style={{ background: 'rgba(245,158,11,0.15)' }}><svg viewBox="0 0 24 24" fill="none" stroke="var(--accent-yellow)" strokeWidth="2"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14"/></svg></div>
          <div className="stat-value">{stats?.new_insights || 0}</div>
          <div className="stat-label">New Insights</div>
          <div className="stat-change">{stats?.total_analyses || 0} analyses</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/workflows')}>
          <div className="stat-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="3" width="6" height="6" rx="1"/><rect x="9" y="15" width="6" height="6" rx="1"/><path d="M6 9v3a1 1 0 0 0 1 1h4"/><path d="M18 9v3a1 1 0 0 1-1 1h-4"/></svg></div>
          <div className="stat-value">{stats?.active_workflows || 0}</div>
          <div className="stat-label">Active Workflows</div>
          <div className="stat-change">System: <span className={`pill pill-${stats?.system_health || 'healthy'}`}>{stats?.system_health || 'healthy'}</span></div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Activity</h3>
          </div>
          <div className="card-body">
            <div className="activity-list">
              {activity.map(item => (
                <div key={item.id} className="activity-item" onClick={() => navigateToEntity(item.entity_type, item.entity_id)}>
                  <div className={`activity-icon ${getActivityIcon(item.activity_type)}`}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
                  </div>
                  <div className="activity-content">
                    <div className="activity-title">{item.title}</div>
                    <div className="activity-desc">{item.description}</div>
                  </div>
                  <div className="activity-time">{formatTime(item.timestamp)}</div>
                </div>
              ))}
              {activity.length === 0 && <div className="empty-state"><p className="empty-text">No recent activity</p></div>}
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Performance Metrics</h3>
            <select className="filter-input" value={timeRange} onChange={e => setTimeRange(e.target.value)} style={{ width: 'auto' }}>
              <option value="1h">Last Hour</option>
              <option value="24h">Last 24 Hours</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
            </select>
          </div>
          <div className="card-body">
            {performance && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="detail-row" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                  <div className="detail-label">Avg Execution Time</div>
                  <div className="detail-value">{performance.avg_execution_time_ms.toFixed(0)}ms</div>
                </div>
                <div className="detail-row" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                  <div className="detail-label">Success Rate</div>
                  <div className="detail-value">{(performance.success_rate * 100).toFixed(1)}%</div>
                </div>
                <div className="detail-row" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                  <div className="detail-label">Throughput</div>
                  <div className="detail-value">{performance.throughput_per_hour.toFixed(1)}/hr</div>
                </div>
                <div className="detail-row" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                  <div className="detail-label">Total Executions</div>
                  <div className="detail-value">{performance.total_executions}</div>
                </div>
                <div className="detail-row" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                  <div className="detail-label">CPU Usage</div>
                  <div style={{ width: '100%' }}>
                    <div className="progress-bar" style={{ marginTop: 8 }}><div className="progress-fill" style={{ width: `${performance.cpu_utilization * 100}%` }} /></div>
                  </div>
                </div>
                <div className="detail-row" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                  <div className="detail-label">Memory Usage</div>
                  <div style={{ width: '100%' }}>
                    <div className="progress-bar" style={{ marginTop: 8 }}><div className="progress-fill green" style={{ width: `${performance.memory_utilization * 100}%` }} /></div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}