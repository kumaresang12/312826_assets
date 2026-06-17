import { useEffect, useState } from 'react';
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
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="card-grid">
        <div className="card stat-card" onClick={() => navigate('/students')}>
          <div className="stat-value">{stats.total_students}</div>
          <div className="stat-label">Total Students</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/students?status=completed')}>
          <div className="stat-value">{stats.students_completed}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/students?status=in_progress')}>
          <div className="stat-value">{stats.students_in_progress}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/students?status=pending')}>
          <div className="stat-value">{stats.students_pending}</div>
          <div className="stat-label">Pending</div>
        </div>
      </div>
      <div className="card-grid">
        <div className="card stat-card" onClick={() => navigate('/documents?status=pending')}>
          <div className="stat-value">{stats.documents_pending_review}</div>
          <div className="stat-label">Documents Pending Review</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/documents?status=approved')}>
          <div className="stat-value">{stats.documents_approved}</div>
          <div className="stat-label">Documents Approved</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/documents?status=rejected')}>
          <div className="stat-value">{stats.documents_rejected}</div>
          <div className="stat-label">Documents Rejected</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">{(stats.orientation_completion_rate * 100).toFixed(1)}%</div>
          <div className="stat-label">Orientation Completion Rate</div>
        </div>
      </div>
    </div>
  );
}