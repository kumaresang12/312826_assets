import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats, MigrationTaskResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadStats(); }, []);
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleString() : '-';
  if (loading) return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  if (error) return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p><button className="btn btn-primary" onClick={loadStats}>Retry</button></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="refresh-btn" onClick={loadStats} title="Refresh">🔄</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/services')}>
          <div className="stat-label">Total Services</div>
          <div className="stat-value">{stats.total_services}</div>
          <div className="stat-breakdown">
            <span className="stat-item">Pending: {stats.services_by_status.pending}</span>
            <span className="stat-item">In Progress: {stats.services_by_status.in_progress}</span>
            <span className="stat-item">Migrated: {stats.services_by_status.migrated}</span>
            <span className="stat-item">Rolled Back: {stats.services_by_status.rolled_back}</span>
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{stats.total_tasks}</div>
          <div className="stat-breakdown">
            <span className="stat-item">Queued: {stats.tasks_by_status.queued}</span>
            <span className="stat-item">Running: {stats.tasks_by_status.running}</span>
            <span className="stat-item">Completed: {stats.tasks_by_status.completed}</span>
            <span className="stat-item">Failed: {stats.tasks_by_status.failed}</span>
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/contracts')}>
          <div className="stat-label">API Contracts</div>
          <div className="stat-value">{stats.total_contracts}</div>
          <div className="stat-breakdown">
            <span className="stat-item">Verified: {stats.contracts_by_parity.verified}</span>
            <span className="stat-item">Mismatch: {stats.contracts_by_parity.mismatch}</span>
            <span className="stat-item">Pending: {stats.contracts_by_parity.pending}</span>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Tasks</h2>
        </div>
        {stats.recent_tasks.length === 0 ? (
          <div className="empty-state"><p>No recent tasks</p></div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Task #</th>
                  <th>Name</th>
                  <th>Service</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_tasks.map((task: MigrationTaskResponse) => (
                  <tr key={task.id} className="clickable" onClick={() => navigate(`/tasks/${task.id}`)}>
                    <td>{task.task_number}</td>
                    <td>{task.name}</td>
                    <td>{task.service_name}</td>
                    <td><span className={`pill pill-${task.task_type}`}>{task.task_type.replace('_', ' ')}</span></td>
                    <td><span className={`pill pill-${task.status}`}>{task.status}</span></td>
                    <td>{formatDate(task.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}