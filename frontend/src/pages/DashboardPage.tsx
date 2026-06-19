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
    try {
      const data = await get_dashboard_summary();
      setSummary(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, []);
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="refresh-btn" onClick={loadData} title="Refresh">🔄</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{summary.total_applications}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/waves')}>
          <div className="stat-label">Total Waves</div>
          <div className="stat-value">{summary.total_waves}</div>
          <div className="stat-subtext">{summary.active_waves} active</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/executions?status=running')}>
          <div className="stat-label">Executions This Week</div>
          <div className="stat-value">{summary.executions_this_week}</div>
          <div className="stat-subtext">{summary.total_executions} total</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Success Rate</div>
          <div className="stat-value">{summary.success_rate_percent.toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Downtime</div>
          <div className="stat-value">{summary.average_downtime_minutes.toFixed(0)} min</div>
          <div className="stat-subtext">{summary.total_downtime_minutes} min total</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Applications by Status</div>
        <div className="card-body">
          <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
            <div><span className="pill pill-gray">Pending</span> {summary.applications_by_status.pending}</div>
            <div><span className="pill pill-blue">In Progress</span> {summary.applications_by_status.in_progress}</div>
            <div><span className="pill pill-green">Completed</span> {summary.applications_by_status.completed}</div>
            <div><span className="pill pill-red">Failed</span> {summary.applications_by_status.failed}</div>
            <div><span className="pill pill-orange">Rollback</span> {summary.applications_by_status.rollback}</div>
          </div>
        </div>
      </div>
    </div>
  );
}