import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_recent_activity } from '../api-client';
import type { DashboardStatsResponse, ActivityResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [activity, setActivity] = useState<ActivityResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState('week');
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
  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'document_uploaded': return { icon: '📄', bg: 'var(--info-bg)', color: 'var(--info)' };
      case 'extraction_started': case 'extraction_completed': return { icon: '⚙️', bg: 'var(--warning-bg)', color: 'var(--warning)' };
      case 'validation_completed': return { icon: '✓', bg: 'var(--success-bg)', color: 'var(--success)' };
      case 'workflow_executed': return { icon: '🔄', bg: 'var(--accent-primary)', color: 'white' };
      case 'agent_registered': return { icon: '🤖', bg: 'var(--success-bg)', color: 'var(--success)' };
      case 'integration_connected': return { icon: '🔗', bg: 'var(--info-bg)', color: 'var(--info)' };
      default: return { icon: '📌', bg: 'var(--gray-bg)', color: 'var(--gray)' };
    }
  };
  const navigateToEntity = (entity_type: string, entity_id: string) => {
    const routes: Record<string, string> = {
      document: '/documents',
      extraction_job: '/extraction-jobs',
      workflow: '/workflows',
      agent: '/agents',
      integration: '/integrations'
    };
    const route = routes[entity_type] || '/';
    navigate(`${route}/${entity_id}`);
  };
  if (error) return <div className="card"><div className="empty-state"><div className="empty-state-title">Error</div><p>{error}</p><button className="btn btn-primary" onClick={loadData}>Retry</button></div></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Document Processing Pipeline Overview</p>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <select className="select" value={period} onChange={e => setPeriod(e.target.value)}>
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="year">This Year</option>
          </select>
          <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
        </div>
      </div>
      {loading ? (
        <div className="stats-grid">
          {[...Array(6)].map((_, i) => <div key={i} className="stat-card"><div className="skeleton" style={{ height: 120 }} /></div>)}
        </div>
      ) : stats && (
        <>
          <div className="stats-grid">
            <div className="stat-card" onClick={() => navigate('/documents')}>
              <div className="stat-icon primary">📄</div>
              <div className="stat-value">{stats.total_documents}</div>
              <div className="stat-label">Total Documents</div>
            </div>
            <div className="stat-card" onClick={() => navigate('/documents?status=pending')}>
              <div className="stat-icon warning">⏳</div>
              <div className="stat-value">{stats.documents_pending}</div>
              <div className="stat-label">Documents Pending</div>
            </div>
            <div className="stat-card" onClick={() => navigate('/documents?status=failed')}>
              <div className="stat-icon error">❌</div>
              <div className="stat-value">{stats.documents_failed}</div>
              <div className="stat-label">Documents Failed</div>
            </div>
            <div className="stat-card" onClick={() => navigate('/extraction-jobs')}>
              <div className="stat-icon primary">⚙️</div>
              <div className="stat-value">{stats.extraction_jobs_running}</div>
              <div className="stat-label">Jobs Running</div>
            </div>
            <div className="stat-card" onClick={() => navigate('/workflows?status=active')}>
              <div className="stat-icon success">🔄</div>
              <div className="stat-value">{stats.active_workflows}</div>
              <div className="stat-label">Active Workflows</div>
            </div>
            <div className="stat-card" onClick={() => navigate('/agents?status=active')}>
              <div className="stat-icon success">🤖</div>
              <div className="stat-value">{stats.active_agents}</div>
              <div className="stat-label">Active Agents</div>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Processing Statistics</h3>
              </div>
              <div style={{ display: 'grid', gap: '16px' }}>
                <div className="detail-row">
                  <span className="detail-label">Documents Processed</span>
                  <span className="detail-value">{stats.documents_processed}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Extraction Jobs Completed</span>
                  <span className="detail-value">{stats.extraction_jobs_completed}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Validation Success Rate</span>
                  <span className="detail-value">{stats.validation_success_rate.toFixed(1)}%</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Connected Integrations</span>
                  <span className="detail-value">{stats.connected_integrations}</span>
                </div>
              </div>
            </div>
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Recent Activity</h3>
              </div>
              <div className="activity-list">
                {activity.length === 0 ? (
                  <div className="empty-state-text">No recent activity</div>
                ) : (
                  activity.slice(0, 5).map(a => {
                    const iconStyle = getActivityIcon(a.activity_type);
                    return (
                      <div key={a.id} className="activity-item" onClick={() => navigateToEntity(a.entity_type, a.entity_id)}>
                        <div className="activity-icon" style={{ background: iconStyle.bg, color: iconStyle.color }}>{iconStyle.icon}</div>
                        <div className="activity-content">
                          <div className="activity-title">{a.entity_name}</div>
                          <div className="activity-desc">{a.description}</div>
                          <div className="activity-time">{new Date(a.created_at).toLocaleString()}</div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}