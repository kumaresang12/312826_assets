import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_dashboard_activity } from '../api-client';
import type { DashboardStatsResponse, DashboardActivityResponse, DashboardPeriod } from '../types';
import { DASHBOARD_PERIOD_OPTIONS } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [activity, setActivity] = useState<DashboardActivityResponse | null>(null);
  const [period, setPeriod] = useState<DashboardPeriod>('week');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, activityRes] = await Promise.all([
        get_dashboard_stats(period),
        get_dashboard_activity(10),
      ]);
      setStats(statsRes);
      setActivity(activityRes);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [period]);
  const getActivityIcon = (type: string) => {
    const icons: Record<string, string> = {
      document_uploaded: '📄',
      extraction_completed: '🔍',
      validation_completed: '✓',
      workflow_executed: '🔄',
      pipeline_completed: '⚙️',
      error_occurred: '❌',
    };
    return icons[type] || '📌';
  };
  const getActivityRoute = (item: { entity_type: string; entity_id: string }) => {
    const routes: Record<string, string> = {
      document: '/documents',
      extraction: '/extractions',
      workflow: '/workflows',
      pipeline: '/pipelines',
      workflow_execution: '/workflow-executions',
      pipeline_execution: '/executions',
    };
    return `${routes[item.entity_type] || '/'}/${item.entity_id}`;
  };
  if (error) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">⚠️</div>
        <div className="empty-state-title">Error loading dashboard</div>
        <p className="empty-state-text">{error}</p>
        <button className="btn btn-primary" onClick={loadData}>Retry</button>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of your document processing pipeline</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <select
            className="select filter-select"
            value={period}
            onChange={(e) => setPeriod(e.target.value as DashboardPeriod)}
          >
            {DASHBOARD_PERIOD_OPTIONS.map((p) => (
              <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
            ))}
          </select>
          <button className="btn btn-secondary" onClick={loadData} disabled={loading}>
            {loading ? '⏳' : '🔄'} Refresh
          </button>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/documents?status=extracted')}>
          <div className="stat-icon blue">📄</div>
          <div className="stat-value">{loading ? '—' : stats?.documents_processed ?? 0}</div>
          <div className="stat-label">Documents Processed</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/documents?status=pending')}>
          <div className="stat-icon yellow">⏳</div>
          <div className="stat-value">{loading ? '—' : stats?.documents_pending ?? 0}</div>
          <div className="stat-label">Pending</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/documents?status=failed')}>
          <div className="stat-icon red">❌</div>
          <div className="stat-value">{loading ? '—' : stats?.documents_failed ?? 0}</div>
          <div className="stat-label">Failed</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/workflow-executions')}>
          <div className="stat-icon purple">🔄</div>
          <div className="stat-value">{loading ? '—' : stats?.workflows_executed ?? 0}</div>
          <div className="stat-label">Workflows Run</div>
        </div>
      </div>
      <div className="detail-grid">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Processing Statistics</h3>
          </div>
          <div className="card-body">
            {loading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="loading-skeleton" style={{ height: '40px' }} />
                ))}
              </div>
            ) : (
              <>
                <div className="detail-row">
                  <span className="detail-label">Extractions Completed</span>
                  <span className="detail-value">{stats?.extractions_completed ?? 0}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Validations Passed</span>
                  <span className="detail-value" style={{ color: 'var(--accent-green)' }}>
                    {stats?.validations_passed ?? 0}
                  </span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Validations Failed</span>
                  <span className="detail-value" style={{ color: 'var(--accent-red)' }}>
                    {stats?.validations_failed ?? 0}
                  </span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Avg Processing Time</span>
                  <span className="detail-value">{stats?.average_processing_time_ms ?? 0}ms</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Avg Confidence Score</span>
                  <span className="detail-value">
                    {stats?.average_confidence_score ? (stats.average_confidence_score * 100).toFixed(1) + '%' : '—'}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Activity</h3>
          </div>
          <div className="card-body">
            {loading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="loading-skeleton" style={{ height: '60px' }} />
                ))}
              </div>
            ) : activity?.items.length ? (
              <div className="activity-list">
                {activity.items.map((item) => (
                  <div
                    key={item.id}
                    className="activity-item"
                    onClick={() => navigate(getActivityRoute(item))}
                  >
                    <div className={`activity-icon stat-icon ${item.status === 'failed' || item.activity_type === 'error_occurred' ? 'red' : 'blue'}`}>
                      {getActivityIcon(item.activity_type)}
                    </div>
                    <div className="activity-content">
                      <div className="activity-title">{item.entity_name}</div>
                      <div className="activity-meta">
                        {item.message} • {new Date(item.timestamp).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state" style={{ padding: '32px' }}>
                <p>No recent activity</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}