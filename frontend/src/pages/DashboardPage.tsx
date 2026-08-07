import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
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
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state" style={{ color: 'var(--color-error)' }}>{error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/employees')}>
          <div className="stat-label">Total Employees</div>
          <div className="stat-value info">{stats.total_employees_onboarding}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/employees?status=pending')}>
          <div className="stat-label">Pending</div>
          <div className="stat-value warning">{stats.pending_employees}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/employees?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value info">{stats.in_progress_employees}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/employees?status=completed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value success">{stats.completed_employees}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/employees?status=failed')}>
          <div className="stat-label">Failed</div>
          <div className="stat-value error">{stats.failed_employees}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Day 1 Readiness</div>
          <div className="stat-value success">{stats.day1_readiness_rate.toFixed(1)}%</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/provisioning?status=failed')}>
          <div className="stat-label">Failed Tasks</div>
          <div className="stat-value error">{stats.failed_provisioning_tasks}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/compliance?status=pending')}>
          <div className="stat-label">Overdue Checks</div>
          <div className="stat-value error">{stats.overdue_compliance_checks}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending Tasks</div>
          <div className="stat-value warning">{stats.pending_provisioning_tasks}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Provisioning Time</div>
          <div className="stat-value">{stats.avg_provisioning_time_hours.toFixed(1)}h</div>
        </div>
      </div>
    </div>
  );
}