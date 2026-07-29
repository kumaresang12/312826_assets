import { useState, useEffect } from 'react'
import { get_operations_dashboard } from '../api-client'
import type { OperationsDashboard } from '../types'
import { TIME_RANGE_OPTIONS } from '../types'

export default function OperationsPage() {
  const [dashboard, setDashboard] = useState<OperationsDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<string>('6h');
  const [autoRefresh, setAutoRefresh] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadDashboard = async (range = timeRange) => {
    try {
      setLoading(true);
      const data = await get_operations_dashboard(range);
      setDashboard(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
    
    const interval = setInterval(() => {
      loadDashboard();
    }, 30000);

    setAutoRefresh(interval);

    return () => {
      if (autoRefresh) clearInterval(autoRefresh);
      clearInterval(interval);
    };
  }, [timeRange]);

  const handleTimeRangeChange = (range: string) => {
    setTimeRange(range);
    loadDashboard(range);
  };

  const getAlertSeverityClass = (severity: string) => {
    switch (severity) {
      case 'critical': return 'badge badge-critical';
      case 'warning': return 'badge badge-warning';
      case 'info': return 'badge badge-healthy';
      default: return 'badge badge-pending';
    }
  };

  if (loading && !dashboard) return <div className="loading">Loading operations dashboard...</div>;
  if (error) return <div className="card">Error: {error}</div>;
  if (!dashboard) return <div className="card">No dashboard data available</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Operations Dashboard</h1>
        <p className="page-subtitle">Real-time metrics and system monitoring</p>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <select
            className="form-select"
            value={timeRange}
            onChange={(e) => handleTimeRangeChange(e.target.value)}
          >
            {TIME_RANGE_OPTIONS.map(range => (
              <option key={range} value={range}>{range}</option>
            ))}
          </select>
          <button onClick={() => loadDashboard()} className="btn btn-secondary">
            Refresh All
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Real-time Metrics</h2>
          <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            Auto-refreshes every 30 seconds
          </span>
        </div>
        <div className="metrics-grid">
          <div className="metric-card">
            <div className="metric-header">
              <span className="metric-title">CPU Usage</span>
            </div>
            <div className="metric-value">
              {dashboard.real_time_metrics.cpu_usage_pct.toFixed(1)}
              <span className="metric-unit">%</span>
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-header">
              <span className="metric-title">Memory Usage</span>
            </div>
            <div className="metric-value">
              {dashboard.real_time_metrics.memory_usage_pct.toFixed(1)}
              <span className="metric-unit">%</span>
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-header">
              <span className="metric-title">Database Locks</span>
            </div>
            <div className="metric-value">{dashboard.real_time_metrics.db_locks_count}</div>
          </div>
          <div className="metric-card">
            <div className="metric-header">
              <span className="metric-title">Queue Depth</span>
            </div>
            <div className="metric-value">{dashboard.real_time_metrics.queue_depth}</div>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Alerts</h2>
          </div>
          {dashboard.recent_alerts.length === 0 ? (
            <div className="empty-state">
              <h3>No recent alerts</h3>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {dashboard.recent_alerts.map(alert => (
                <div key={alert.id} style={{ 
                  padding: '1rem', 
                  border: '1px solid var(--border-color)', 
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--background-alt)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                    <span className={getAlertSeverityClass(alert.severity)}>
                      {alert.severity}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      {new Date(alert.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.25rem' }}>
                    {alert.system_name}
                  </div>
                  <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                    {alert.message}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Correlation Events</h2>
          </div>
          {dashboard.correlation_events.length === 0 ? (
            <div className="empty-state">
              <h3>No correlation events</h3>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {dashboard.correlation_events.map(event => (
                <div key={event.id} style={{ 
                  padding: '1rem', 
                  border: '1px solid var(--border-color)', 
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--background-alt)',
                  cursor: 'pointer'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                    <div style={{ fontSize: '0.875rem', fontWeight: '500' }}>
                      {event.event_type}
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      {new Date(event.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                    Confidence: {(event.confidence_score * 100).toFixed(1)}%
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                    {event.affected_systems.map((system, index) => (
                      <span key={index} className="badge badge-open">
                        {system}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}