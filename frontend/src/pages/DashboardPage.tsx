import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary, ExecutionResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_summary();
        setSummary(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const getExecutionStatusClass = (status: string) => {
    switch (status) {
      case 'queued': return 'pill-gray';
      case 'running': return 'pill-blue';
      case 'completed': return 'pill-green';
      case 'failed': return 'pill-red';
      case 'cancelled': return 'pill-orange';
      default: return 'pill-gray';
    }
  };
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{summary.total_applications}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications?status=pending')}>
          <div className="stat-label">Pending</div>
          <div className="stat-value" style={{ color: 'var(--gray-500)' }}>
            {summary.applications_by_status.pending}
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value" style={{ color: 'var(--primary)' }}>
            {summary.applications_by_status.in_progress}
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications?status=migrated')}>
          <div className="stat-label">Migrated</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>
            {summary.applications_by_status.migrated}
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications?status=failed')}>
          <div className="stat-label">Failed</div>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>
            {summary.applications_by_status.failed}
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/waves?status=active')}>
          <div className="stat-label">Active Waves</div>
          <div className="stat-value">{summary.active_waves} / {summary.total_waves}</div>
        </div>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Recent Executions</h3>
        {summary.recent_executions.length === 0 ? (
          <div className="empty-state">
            <p>No recent executions</p>
          </div>
        ) : (
          <div className="recent-list">
            {summary.recent_executions.map((exec: ExecutionResponse) => (
              <div
                key={exec.id}
                className="recent-item"
                onClick={() => navigate(`/executions/${exec.id}`)}
              >
                <div>
                  <strong>{exec.execution_number}</strong>
                  <span style={{ marginLeft: '0.5rem', color: 'var(--gray-500)' }}>
                    {exec.application_name}
                  </span>
                </div>
                <span className={`pill ${getExecutionStatusClass(exec.status)}`}>
                  {exec.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}