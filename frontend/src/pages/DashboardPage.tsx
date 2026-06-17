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
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <h3 style={{ marginBottom: '0.75rem', color: 'var(--gray-700)' }}>Students Overview</h3>
      <div className="stats-grid">
        <div className="stat-card primary" onClick={() => navigate('/students')}>
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{stats.total_students}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/students?status=pending')}>
          <div className="stat-label">Pending</div>
          <div className="stat-value">{stats.students_pending}</div>
        </div>
        <div className="stat-card" style={{ borderLeft: '4px solid #3b82f6' }} onClick={() => navigate('/students?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{stats.students_in_progress}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/students?status=completed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value">{stats.students_completed}</div>
        </div>
      </div>
      <h3 style={{ marginBottom: '0.75rem', color: 'var(--gray-700)' }}>Documents Overview</h3>
      <div className="stats-grid">
        <div className="stat-card primary">
          <div className="stat-label">Total Documents</div>
          <div className="stat-value">{stats.total_documents}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/documents?verification_status=pending')}>
          <div className="stat-label">Pending Review</div>
          <div className="stat-value">{stats.documents_pending_review}</div>
        </div>
        <div className="stat-card success">
          <div className="stat-label">Verified</div>
          <div className="stat-value">{stats.documents_verified}</div>
        </div>
        <div className="stat-card danger">
          <div className="stat-label">Rejected</div>
          <div className="stat-value">{stats.documents_rejected}</div>
        </div>
      </div>
      <h3 style={{ marginBottom: '0.75rem', color: 'var(--gray-700)' }}>Tasks Overview</h3>
      <div className="stats-grid">
        <div className="stat-card primary">
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{stats.total_tasks}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/tasks?is_overdue=true')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value">{stats.tasks_overdue}</div>
        </div>
        <div className="stat-card success">
          <div className="stat-label">Avg Progress</div>
          <div className="stat-value">{stats.average_progress_percentage.toFixed(1)}%</div>
        </div>
      </div>
    </div>
  );
}