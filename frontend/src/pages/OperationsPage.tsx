import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_operations_dashboard } from '../api-client';
import type { OperationsDashboardResponse } from '../types';

function OperationsPage() {
  const [data, setData] = useState<OperationsDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(() => {
        loadDashboard();
      }, 30000);
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const result = await get_operations_dashboard();
      setData(result);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSystemClick = (systemId: string) => {
    navigate(`/anomalies?system_id=${systemId}`);
  };

  if (loading && !data) {
    return <div className="loading">Loading operations dashboard...</div>;
  }

  if (error) {
    return <div className="card">Error: {error}</div>;
  }

  if (!data) {
    return <div className="card">No data available</div>;
  }

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Operations Dashboard</h2>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
              />
              Auto-refresh (30s)
            </label>
            <button onClick={loadDashboard} className="button button-secondary">
              Refresh
            </button>
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card" onClick={() => navigate('/incidents')}>
            <div className="stat-label">Active Incidents</div>
            <div className="stat-value">{data.active_incidents}</div>
          </div>

          <div className="stat-card" onClick={() => navigate('/recommendations')}>
            <div className="stat-label">Pending Approvals</div>
            <div className="stat-value">{data.pending_approvals}</div>
          </div>

          <div className="stat-card" onClick={() => navigate('/anomalies')}>
            <div className="stat-label">Recent Anomalies</div>
            <div className="stat-value">{data.recent_anomalies}</div>
          </div>
        </div>

        <div>
          <h3 style={{ marginBottom: '16px', fontSize: '16px', fontWeight: '600' }}>System Health</h3>
          <div className="system-health-grid">
            {data.system_health.map((system, index) => (
              <div
                key={index}
                className="system-card"
                onClick={() => handleSystemClick(system.system_id)}
              >
                <div className="system-status">
                  <div className={`status-dot status-${system.status}`} />
                  <span style={{ fontWeight: '500' }}>{system.system_id}</span>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--gray-600)', marginBottom: '8px' }}>
                  Health Score: {system.health_score.toFixed(1)}%
                </div>
                <div className="progress-bar">
                  <div
                    className="progress-fill"
                    style={{ 
                      width: `${system.health_score}%`,
                      backgroundColor: system.status === 'healthy' ? 'var(--success-color)' :
                                     system.status === 'warning' ? 'var(--warning-color)' :
                                     'var(--error-color)'
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default OperationsPage;