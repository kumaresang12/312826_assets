import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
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
  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        Loading dashboard...
      </div>
    );
  }
  if (error) {
    return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  }
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-label">Total Modules</div>
          <div className="stat-value">{stats.total_modules}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed Modules</div>
          <div className="stat-value success">{stats.completed_modules}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{stats.in_progress_modules}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{stats.total_tasks}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed Tasks</div>
          <div className="stat-value success">{stats.completed_tasks}</div>
        </div>
        <div className="stat-card clickable" onClick={() => navigate('/tasks?status=todo')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value danger">{stats.overdue_tasks}</div>
        </div>
      </div>
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-label">Overall Progress</div>
          <div className="stat-value">{stats.overall_progress}%</div>
          <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
            <div className="progress-fill" style={{ width: `${stats.overall_progress}%` }}></div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Test Coverage</div>
          <div className="stat-value">{stats.average_test_coverage?.toFixed(1) ?? 0}%</div>
          <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
            <div className="progress-fill" style={{ width: `${stats.average_test_coverage ?? 0}%` }}></div>
          </div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginTop: '1.5rem' }}>
        <div className="card">
          <h3 className="section-title" style={{ marginTop: 0 }}>Modules by Status</h3>
          {stats.modules_by_status.map((item) => (
            <div key={item.status} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--gray-100)' }}>
              <span style={{ textTransform: 'capitalize' }}>{item.status.replace('_', ' ')}</span>
              <span style={{ fontWeight: 600 }}>{item.count}</span>
            </div>
          ))}
        </div>
        <div className="card">
          <h3 className="section-title" style={{ marginTop: 0 }}>Tasks by Priority</h3>
          {stats.tasks_by_priority.map((item) => (
            <div key={item.priority} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--gray-100)' }}>
              <span style={{ textTransform: 'capitalize' }}>{item.priority}</span>
              <span style={{ fontWeight: 600 }}>{item.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}