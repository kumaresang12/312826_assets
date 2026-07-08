import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_metrics } from '../api-client';
import type { DashboardMetrics } from '../types';

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();

  const loadMetrics = async () => {
    try {
      setLoading(true);
      const data = await get_dashboard_metrics();
      setMetrics(data);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMetrics();
  }, []);

  const handleRefresh = async () => {
    await loadMetrics();
    setToast('Metrics refreshed');
    setTimeout(() => setToast(null), 3000);
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="loading-spinner" />
        Loading dashboard metrics...
      </div>
    );
  }

  if (!metrics) {
    return <div>Failed to load metrics</div>;
  }

  return (
    <div>
      {toast && (
        <div className="toast success">
          {toast}
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem' }}>
        <h2>Migration Dashboard</h2>
        <button onClick={handleRefresh} className="btn btn-secondary">
          🔄 Refresh
        </button>
      </div>

      <div className="metrics-grid">
        <div className="metric-card" onClick={() => navigate('/waves?status=in_progress')}>
          <div className="metric-value">{metrics.active_waves}</div>
          <div className="metric-label">Active Waves</div>
          <div className="metric-change positive">Sprint velocity: {metrics.sprint_velocity.toFixed(1)}</div>
        </div>

        <div className="metric-card" onClick={() => navigate('/components?status=completed')}>
          <div className="metric-value">{metrics.completed_components}</div>
          <div className="metric-label">Components Completed</div>
          <div className="metric-change positive">
            {metrics.total_components > 0 
              ? `${((metrics.completed_components / metrics.total_components) * 100).toFixed(1)}% of total`
              : 'No components'
            }
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-value">{metrics.overall_progress.toFixed(1)}%</div>
          <div className="metric-label">Overall Progress</div>
          <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
            <div 
              className="progress-fill" 
              style={{ width: `${metrics.overall_progress}%` }}
            />
          </div>
        </div>

        <div className="metric-card" onClick={() => navigate('/components')}>
          <div className="metric-value">{metrics.test_coverage.toFixed(1)}%</div>
          <div className="metric-label">Test Coverage</div>
          <div className="metric-change positive">
            LCP improvement: {metrics.lcp_improvement.toFixed(2)}ms
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-title">Migration Overview</div>
        </div>
        <div className="card-content">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '2rem' }}>
            <div>
              <h4 style={{ marginBottom: '1rem', color: '#6b7280' }}>Waves by Status</h4>
              {metrics.waves_by_status && Object.entries(metrics.waves_by_status).map(([status, count]) => (
                <div key={status} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span className={`status-pill status-${status}`}>{status}</span>
                  <span>{count}</span>
                </div>
              ))}
            </div>
            
            <div>
              <h4 style={{ marginBottom: '1rem', color: '#6b7280' }}>Components by Framework</h4>
              {metrics.components_by_framework && Object.entries(metrics.components_by_framework).map(([framework, count]) => (
                <div key={framework} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <span className={`status-pill framework-${framework}`}>{framework}</span>
                  <span>{count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}