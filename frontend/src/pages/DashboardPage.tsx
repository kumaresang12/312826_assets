import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-label">Total Components</div>
          <div className="stat-value accent">{stats.total_components}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-label">Open Defects</div>
          <div className="stat-value open">{stats.open_defects}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?severity=critical')}>
          <div className="stat-label">Critical Defects</div>
          <div className="stat-value critical">{stats.critical_defects}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Migration Progress</div>
          <div className="stat-value accent">{stats.migration_progress_percent.toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Defects</div>
          <div className="stat-value">{stats.total_defects}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Unit Coverage</div>
          <div className="stat-value">{stats.average_unit_coverage.toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Integration Coverage</div>
          <div className="stat-value">{stats.average_integration_coverage.toFixed(1)}%</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <h3 className="section-title">Components by Status</h3>
          <div className="breakdown-grid">
            {Object.entries(stats.components_by_status).map(([key, val]) => (
              <div key={key} className="breakdown-item">
                <div className="breakdown-value">{val}</div>
                <div className="breakdown-label">{key.replace('_', ' ')}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <h3 className="section-title">Components by Wave</h3>
          <div className="breakdown-grid">
            {Object.entries(stats.components_by_wave).map(([key, val]) => (
              <div key={key} className="breakdown-item">
                <div className="breakdown-value">{val}</div>
                <div className="breakdown-label">{key.replace('_', ' ')}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
export default DashboardPage;