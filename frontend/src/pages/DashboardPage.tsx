import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats, SyncJobResponse } from '../types';
export default function DashboardPage() {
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
  const getJobStatusClass = (status: string) => {
    switch (status) {
      case 'completed': return 'pill-completed';
      case 'running': return 'pill-running';
      case 'failed': return 'pill-failed';
      default: return 'pill-pending';
    }
  };
  if (loading) return <div className="spinner"></div>;
  if (error) return <div className="card"><div className="card-body" style={{ color: 'var(--error)' }}>Error: {error}</div></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/pipelines')}>
          <div className="stat-label">Total Pipelines</div>
          <div className="stat-value">{stats.total_pipelines}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/pipelines?status=active')}>
          <div className="stat-label">Active Pipelines</div>
          <div className="stat-value success">{stats.active_pipelines}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/pipelines?status=paused')}>
          <div className="stat-label">Paused Pipelines</div>
          <div className="stat-value warning">{stats.paused_pipelines}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/pipelines?status=error')}>
          <div className="stat-label">Error Pipelines</div>
          <div className="stat-value error">{stats.error_pipelines}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/sync-jobs')}>
          <div className="stat-label">Jobs Today</div>
          <div className="stat-value">{stats.total_sync_jobs_today}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/sync-jobs?status=completed')}>
          <div className="stat-label">Completed Today</div>
          <div className="stat-value success">{stats.completed_jobs_today}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/sync-jobs?status=failed')}>
          <div className="stat-label">Failed Today</div>
          <div className="stat-value error">{stats.failed_jobs_today}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/error-logs?is_resolved=false')}>
          <div className="stat-label">Unresolved Errors</div>
          <div className="stat-value error">{stats.unresolved_errors}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Records Synced</div>
          <div className="stat-value">{stats.total_records_synced.toLocaleString()}</div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">Recent Jobs</div>
        <div className="table-container">
          {stats.recent_jobs.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <p>No recent jobs</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Pipeline</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Records</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_jobs.map((job: SyncJobResponse) => (
                  <tr key={job.id} style={{ cursor: 'pointer' }} onClick={() => navigate('/sync-jobs')}>
                    <td>{job.pipeline_name}</td>
                    <td>{job.job_type.replace('_', ' ')}</td>
                    <td><span className={`pill ${getJobStatusClass(job.status)}`}>{job.status}</span></td>
                    <td>{job.records_processed}</td>
                    <td>{new Date(job.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}