import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_dashboard_summary();
      setSummary(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, []);
  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }
  if (error) {
    return <div className="error-message">{error}</div>;
  }
  if (!summary) {
    return null;
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>
      <div className="stat-grid">
        <div className="stat-card primary" onClick={() => navigate('/modules')}>
          <div className="stat-label">Total Modules</div>
          <div className="stat-value">{summary.total_modules}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/modules?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{summary.modules_by_status.in_progress}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/incidents?status=open')}>
          <div className="stat-label">Open Incidents</div>
          <div className="stat-value">{summary.open_incidents_count}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/incidents?priority=P0')}>
          <div className="stat-label">P0 Incidents</div>
          <div className="stat-value">{summary.p0_incidents_count}</div>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-card">
          <h3 className="detail-card-title">Modules by Status</h3>
          <div className="detail-row">
            <span className="detail-label">Pending</span>
            <span className="detail-value">{summary.modules_by_status.pending}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">In Progress</span>
            <span className="detail-value">{summary.modules_by_status.in_progress}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Testing</span>
            <span className="detail-value">{summary.modules_by_status.testing}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Completed</span>
            <span className="detail-value">{summary.modules_by_status.completed}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Blocked</span>
            <span className="detail-value">{summary.modules_by_status.blocked}</span>
          </div>
        </div>
        <div className="detail-card">
          <h3 className="detail-card-title">Modules by Wave</h3>
          <div className="detail-row">
            <span className="detail-label">Wave 1</span>
            <span className="detail-value">{summary.modules_by_wave.wave_1}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Wave 2</span>
            <span className="detail-value">{summary.modules_by_wave.wave_2}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Wave 3</span>
            <span className="detail-value">{summary.modules_by_wave.wave_3}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Wave 4</span>
            <span className="detail-value">{summary.modules_by_wave.wave_4}</span>
          </div>
        </div>
        <div className="detail-card">
          <h3 className="detail-card-title">Quality Metrics</h3>
          <div className="detail-row">
            <span className="detail-label">Overall Progress</span>
            <span className="detail-value">{summary.overall_progress_percent.toFixed(1)}%</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Avg Test Coverage</span>
            <span className="detail-value">{summary.avg_test_coverage.toFixed(1)}%</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Avg Performance</span>
            <span className="detail-value">{summary.avg_performance_score.toFixed(1)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}