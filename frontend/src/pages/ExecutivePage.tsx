import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_executive_dashboard } from '../api-client'
import type { ExecutiveDashboard } from '../types'

export default function ExecutivePage() {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState<ExecutiveDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const data = await get_executive_dashboard();
      setDashboard(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="card">Error: {error}</div>;
  if (!dashboard) return <div className="card">No dashboard data available</div>;

  const handleSystemHealthClick = () => {
    navigate('/systems?status=warning');
  };

  const handleActiveIncidentsClick = () => {
    navigate('/incidents?status=open');
  };

  const handleSeverityClick = (severity: string) => {
    navigate(`/incidents?severity=${severity}`);
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Executive Dashboard</h1>
        <p className="page-subtitle">SAP Systems Overview and Key Performance Indicators</p>
        <button onClick={loadDashboard} className="btn btn-secondary">
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={handleSystemHealthClick}>
          <div className="stat-card-header">
            <span className="stat-label">System Health</span>
          </div>
          <div className="stat-value">
            {dashboard.system_health.healthy_systems}/{dashboard.system_health.total_systems}
          </div>
          <div className="stat-subtitle">
            {dashboard.system_health.availability_pct.toFixed(1)}% availability
          </div>
        </div>

        <div className="stat-card" onClick={handleActiveIncidentsClick}>
          <div className="stat-card-header">
            <span className="stat-label">Active Incidents</span>
          </div>
          <div className="stat-value">{dashboard.active_incidents.total_count}</div>
          <div className="stat-subtitle">
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', marginTop: '0.5rem' }}>
              <span 
                className="badge badge-p1" 
                style={{ cursor: 'pointer' }}
                onClick={(e) => { e.stopPropagation(); handleSeverityClick('P1'); }}
              >
                P1: {dashboard.active_incidents.p1_count}
              </span>
              <span 
                className="badge badge-p2"
                style={{ cursor: 'pointer' }}
                onClick={(e) => { e.stopPropagation(); handleSeverityClick('P2'); }}
              >
                P2: {dashboard.active_incidents.p2_count}
              </span>
              <span 
                className="badge badge-p3"
                style={{ cursor: 'pointer' }}
                onClick={(e) => { e.stopPropagation(); handleSeverityClick('P3'); }}
              >
                P3: {dashboard.active_incidents.p3_count}
              </span>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Response Time</span>
          </div>
          <div className="stat-value">
            {dashboard.performance_metrics.avg_response_time_ms}
            <span className="metric-unit">ms</span>
          </div>
          <div className="stat-subtitle">Average response time</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">RFC Calls</span>
          </div>
          <div className="stat-value">
            {dashboard.performance_metrics.rfc_calls_per_second.toFixed(1)}
            <span className="metric-unit">/sec</span>
          </div>
          <div className="stat-subtitle">Remote function calls</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Active Users</span>
          </div>
          <div className="stat-value">{dashboard.performance_metrics.active_users}</div>
          <div className="stat-subtitle">Currently logged in</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Batch Jobs</span>
          </div>
          <div className="stat-value">{dashboard.performance_metrics.batch_jobs_running}</div>
          <div className="stat-subtitle">Currently running</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">SLA Status</h2>
        </div>
        <div className="metrics-grid">
          <div className="metric-card">
            <div className="metric-header">
              <span className="metric-title">Current Month SLA</span>
            </div>
            <div className="metric-value">
              {dashboard.sla_status.current_month_pct.toFixed(2)}%
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-header">
              <span className="metric-title">Target SLA</span>
            </div>
            <div className="metric-value">
              {dashboard.sla_status.target_pct.toFixed(2)}%
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '2rem' }}>
        <button onClick={() => navigate('/systems')} className="btn btn-primary">
          View All Systems
        </button>
        <button onClick={() => navigate('/incidents')} className="btn btn-primary">
          View All Incidents
        </button>
      </div>
    </div>
  );
}