import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadStats = async () => {
    setLoading(true);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadStats(); }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p><button className="btn btn-primary" onClick={loadStats}>Retry</button></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{stats.total_students}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/documents?status=pending')}>
          <div className="stat-label">Pending Documents</div>
          <div className="stat-value">{stats.documents_pending_review}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Documents</div>
          <div className="stat-value">{stats.total_documents}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Orientation Completion</div>
          <div className="stat-value">{(stats.orientation_completion_rate * 100).toFixed(1)}%</div>
        </div>
      </div>
      <div className="card">
        <h2 className="section-title">Students by Status</h2>
        <div className="stats-grid">
          <div className="stat-card" onClick={() => navigate('/students?status=incomplete')}>
            <div className="stat-label">Incomplete</div>
            <div className="stat-value">{stats.students_by_status.incomplete}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/students?status=pending_verification')}>
            <div className="stat-label">Pending Verification</div>
            <div className="stat-value">{stats.students_by_status.pending_verification}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/students?status=verified')}>
            <div className="stat-label">Verified</div>
            <div className="stat-value">{stats.students_by_status.verified}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/students?status=active')}>
            <div className="stat-label">Active</div>
            <div className="stat-value">{stats.students_by_status.active}</div>
          </div>
        </div>
      </div>
    </div>
  );
}