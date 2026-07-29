import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_system, get_system_metrics } from '../api-client'
import type { SystemResponse, SystemMetrics } from '../types'
import { TIME_RANGE_OPTIONS } from '../types'

export default function MetricsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [system, setSystem] = useState<SystemResponse | null>(null);
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<string>('1h');

  useEffect(() => {
    if (!id) return;
    
    const loadData = async () => {
      try {
        setLoading(true);
        const [systemData, metricsData] = await Promise.all([
          get_system(id),
          get_system_metrics(id, timeRange)
        ]);
        setSystem(systemData);
        setMetrics(metricsData);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id, timeRange]);

  const refreshMetrics = async () => {
    if (!id) return;
    try {
      const metricsData = await get_system_metrics(id, timeRange);
      setMetrics(metricsData);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const getStatusClass = (status: string) => `badge badge-${status}`;

  if (loading) return <div className="loading">Loading system details...</div>;
  if (error) return <div className="card">Error: {error}</div>;
  if (!system) return <div className="card">System not found</div>;

  return (
    <div>
      <div className="page-header">
        <div className="actions-bar">
          <button onClick={() => navigate(-1)} className="btn btn-secondary">
            ← Back
          </button>
          <button className="btn btn-primary">
            Edit System
          </button>
        </div>
        <h1 className="page-title">System Details</h1>
        <p className="page-subtitle">{system.name}</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">System Information</h2>
          <span className={getStatusClass(system.status)}>
            {system.status}
          </span>
        </div>
        
        <div className="detail-grid">
          <div className="detail-item">
            <span className="detail-label">System Type</span>
            <span className="detail-value">{system.system_type}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Environment</span>
            <span className="detail-value">{system.environment}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Endpoint</span>
            <span className="detail-value">{system.endpoint}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Last Check</span>
            <span className="detail-value">
              {system.last_check ? new Date(system.last_check).toLocaleString() : 'Never'}
            </span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Created At</span>
            <span className="detail-value">{new Date(system.created_at).toLocaleString()}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Updated At</span>
            <span className="detail-value">{new Date(system.updated_at).toLocaleString()}</span>
          </div>
        </div>

        {system.description && (
          <div className="section">
            <h3 className="section-title">Description</h3>
            <p>{system.description}</p>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">System Metrics</h2>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <select
              className="form-select"
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
            >
              {TIME_RANGE_OPTIONS.slice(0, 3).map(range => (
                <option key={range} value={range}>{range}</option>
              ))}
            </select>
            <button onClick={refreshMetrics} className="btn btn-secondary">
              Refresh Metrics
            </button>
          </div>
        </div>

        {metrics ? (
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-header">
                <span className="metric-title">CPU Usage</span>
              </div>
              <div className="metric-value">
                {metrics.cpu_usage.length > 0 
                  ? metrics.cpu_usage[metrics.cpu_usage.length - 1].value.toFixed(1)
                  : 'N/A'
                }
                <span className="metric-unit">%</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                {metrics.cpu_usage.length} data points
              </div>
            </div>

            <div className="metric-card">
              <div className="metric-header">
                <span className="metric-title">Memory Usage</span>
              </div>
              <div className="metric-value">
                {metrics.memory_usage.length > 0 
                  ? metrics.memory_usage[metrics.memory_usage.length - 1].value.toFixed(1)
                  : 'N/A'
                }
                <span className="metric-unit">%</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                {metrics.memory_usage.length} data points
              </div>
            </div>

            <div className="metric-card">
              <div className="metric-header">
                <span className="metric-title">Response Time</span>
              </div>
              <div className="metric-value">
                {metrics.response_times.length > 0 
                  ? metrics.response_times[metrics.response_times.length - 1].value.toFixed(0)
                  : 'N/A'
                }
                <span className="metric-unit">ms</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                {metrics.response_times.length} data points
              </div>
            </div>

            <div className="metric-card">
              <div className="metric-header">
                <span className="metric-title">Error Rate</span>
              </div>
              <div className="metric-value">
                {metrics.error_rates.length > 0 
                  ? metrics.error_rates[metrics.error_rates.length - 1].value.toFixed(2)
                  : 'N/A'
                }
                <span className="metric-unit">%</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                {metrics.error_rates.length} data points
              </div>
            </div>
          </div>
        ) : (
          <div className="empty-state">
            <h3>No metrics data available</h3>
            <p>Metrics will appear here once the system starts reporting data</p>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '2rem' }}>
        <button onClick={() => navigate(`/incidents?system=${system.id}`)} className="btn btn-secondary">
          View Related Incidents
        </button>
      </div>
    </div>
  );
}