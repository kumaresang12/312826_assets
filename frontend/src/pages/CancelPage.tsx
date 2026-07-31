import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_execution, cancel_execution, delete_execution, get_execution_metrics, get_endpoint_metrics } from '../api-client';
import type { ExecutionResponse, MetricsResponse, EndpointMetric } from '../types';

function getStatusPill(status: string) {
  const map: Record<string, string> = {
    pending: 'pill-yellow',
    running: 'pill-blue',
    completed: 'pill-green',
    failed: 'pill-red',
    cancelled: 'pill-gray',
  };
  return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
}

function getProfilePill(profile: string) {
  const map: Record<string, string> = { constant: 'pill-blue', step: 'pill-purple', spike: 'pill-orange' };
  return <span className={`pill ${map[profile] || 'pill-gray'}`}>{profile}</span>;
}

export default function ExecutionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [execution, setExecution] = useState<ExecutionResponse | null>(null);
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null);
  const [endpoints, setEndpoints] = useState<EndpointMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadData = async () => {
    if (!id) return;
    try {
      const [execData, metricsData, endpointsData] = await Promise.all([
        get_execution(id),
        get_execution_metrics(id).catch(() => null),
        get_endpoint_metrics(id).catch(() => ({ endpoints: [] })),
      ]);
      setExecution(execData);
      if (metricsData) setMetrics(metricsData);
      setEndpoints(endpointsData.endpoints);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  useEffect(() => {
    if (execution?.status === 'running') {
      intervalRef.current = setInterval(async () => {
        if (!id) return;
        try {
          const [execData, metricsData, endpointsData] = await Promise.all([
            get_execution(id),
            get_execution_metrics(id).catch(() => null),
            get_endpoint_metrics(id).catch(() => ({ endpoints: [] })),
          ]);
          setExecution(execData);
          if (metricsData) setMetrics(metricsData);
          setEndpoints(endpointsData.endpoints);
        } catch (e) {
          console.error(e);
        }
      }, 5000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [execution?.status, id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleCancel = async () => {
    if (!id || !window.confirm('Are you sure you want to cancel this execution?')) return;
    setCancelling(true);
    try {
      const updated = await cancel_execution(id);
      setExecution(updated);
      setToast('Execution cancelled');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCancelling(false);
    }
  };

  const handleDelete = async () => {
    if (!id || !window.confirm('Are you sure you want to delete this execution?')) return;
    try {
      await delete_execution(id);
      setToast('Execution deleted');
      navigate('/executions');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-title">Error</div><p>{error}</p></div>;
  if (!execution) return null;

  const totalStatusCodes = (metrics?.status_2xx_count || 0) + (metrics?.status_3xx_count || 0) + (metrics?.status_4xx_count || 0) + (metrics?.status_5xx_count || 0);

  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{execution.name || execution.scenario_name}</h1>
          <p style={{ color: 'var(--color-text-secondary)', marginTop: '0.5rem' }}>Execution ID: {execution.id}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/executions')}>← Back</button>
          {execution.status === 'running' && (
            <button className="btn btn-danger" onClick={handleCancel} disabled={cancelling}>
              {cancelling ? 'Cancelling...' : 'Cancel'}
            </button>
          )}
          {['completed', 'failed', 'cancelled'].includes(execution.status) && (
            <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
          )}
        </div>
      </div>
      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">{getStatusPill(execution.status)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Scenario</div>
            <div className="detail-value">{execution.scenario_name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Virtual Users</div>
            <div className="detail-value">{execution.virtual_users}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Load Profile</div>
            <div className="detail-value">{getProfilePill(execution.load_profile)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Ramp Up</div>
            <div className="detail-value">{execution.ramp_up_minutes} min</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Duration</div>
            <div className="detail-value">{execution.duration_minutes} min</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Started</div>
            <div className="detail-value">{execution.started_at ? new Date(execution.started_at).toLocaleString() : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Completed</div>
            <div className="detail-value">{execution.completed_at ? new Date(execution.completed_at).toLocaleString() : '-'}</div>
          </div>
        </div>
        {execution.error_message && (
          <div style={{ marginTop: '1rem', padding: '0.75rem', background: '#fee2e2', borderRadius: 'var(--radius)', color: '#991b1b' }}>
            <strong>Error:</strong> {execution.error_message}
          </div>
        )}
      </div>
      {metrics && (
        <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
          <h2 className="section-title">Real-Time Metrics</h2>
          <div className="metrics-grid">
            <div className="card metric-card">
              <div className="metric-value">{metrics.current_virtual_users}/{metrics.target_virtual_users}</div>
              <div className="metric-label">Virtual Users</div>
            </div>
            <div className="card metric-card">
              <div className="metric-value">{metrics.requests_per_second?.toFixed(1) || 0}</div>
              <div className="metric-label">Requests/sec</div>
            </div>
            <div className="card metric-card">
              <div className="metric-value">{metrics.total_requests?.toLocaleString() || 0}</div>
              <div className="metric-label">Total Requests</div>
            </div>
            <div className="card metric-card">
              <div className="metric-value">{metrics.error_rate_percent?.toFixed(2) || 0}%</div>
              <div className="metric-label">Error Rate</div>
            </div>
          </div>
          <div className="metrics-grid" style={{ marginTop: '1rem' }}>
            <div className="card metric-card">
              <div className="metric-value" style={{ color: 'var(--color-success)' }}>{metrics.response_time_p50_ms?.toFixed(0) || 0} ms</div>
              <div className="metric-label">P50 Response</div>
            </div>
            <div className="card metric-card">
              <div className="metric-value" style={{ color: 'var(--color-warning)' }}>{metrics.response_time_p95_ms?.toFixed(0) || 0} ms</div>
              <div className="metric-label">P95 Response</div>
            </div>
            <div className="card metric-card">
              <div className="metric-value" style={{ color: 'var(--color-error)' }}>{metrics.response_time_p99_ms?.toFixed(0) || 0} ms</div>
              <div className="metric-label">P99 Response</div>
            </div>
          </div>
          {totalStatusCodes > 0 && (
            <div style={{ marginTop: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                <span>Status Code Distribution</span>
                <span>{totalStatusCodes.toLocaleString()} total</span>
              </div>
              <div className="status-bar">
                {metrics.status_2xx_count > 0 && <div className="status-segment status-2xx" style={{ width: `${(metrics.status_2xx_count / totalStatusCodes) * 100}%` }} />}
                {metrics.status_3xx_count > 0 && <div className="status-segment status-3xx" style={{ width: `${(metrics.status_3xx_count / totalStatusCodes) * 100}%` }} />}
                {metrics.status_4xx_count > 0 && <div className="status-segment status-4xx" style={{ width: `${(metrics.status_4xx_count / totalStatusCodes) * 100}%` }} />}
                {metrics.status_5xx_count > 0 && <div className="status-segment status-5xx" style={{ width: `${(metrics.status_5xx_count / totalStatusCodes) * 100}%` }} />}
              </div>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem', fontSize: '0.75rem' }}>
                <span><span style={{ color: 'var(--color-success)' }}>●</span> 2xx: {metrics.status_2xx_count}</span>
                <span><span style={{ color: 'var(--color-primary)' }}>●</span> 3xx: {metrics.status_3xx_count}</span>
                <span><span style={{ color: 'var(--color-warning)' }}>●</span> 4xx: {metrics.status_4xx_count}</span>
                <span><span style={{ color: 'var(--color-error)' }}>●</span> 5xx: {metrics.status_5xx_count}</span>
              </div>
            </div>
          )}
        </div>
      )}
      {endpoints.length > 0 && (
        <div className="card endpoints-table">
          <div style={{ padding: '1rem', borderBottom: '1px solid var(--color-border)' }}>
            <h2 className="section-title" style={{ margin: 0 }}>Endpoint Performance</h2>
          </div>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Method</th>
                  <th>Endpoint</th>
                  <th>Requests</th>
                  <th>P95 (ms)</th>
                  <th>P99 (ms)</th>
                  <th>Error Rate</th>
                </tr>
              </thead>
              <tbody>
                {endpoints.map((ep, i) => (
                  <tr key={i}>
                    <td><span className="method-badge" style={{ color: ep.method === 'GET' ? 'var(--color-success)' : ep.method === 'POST' ? 'var(--color-warning)' : 'var(--color-primary)' }}>{ep.method}</span></td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>{ep.endpoint}</td>
                    <td>{ep.request_count.toLocaleString()}</td>
                    <td>{ep.response_time_p95_ms?.toFixed(0) || '-'}</td>
                    <td>{ep.response_time_p99_ms?.toFixed(0) || '-'}</td>
                    <td style={{ color: ep.error_rate_percent > 5 ? 'var(--color-error)' : 'inherit' }}>{ep.error_rate_percent?.toFixed(2) || 0}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}