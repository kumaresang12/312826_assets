import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const loadStats = async () => {
      try {
        setLoading(true);
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    loadStats();
  }, []);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <p style={{ color: 'var(--error-color)' }}>Error: {error}</p>
      </div>
    );
  }

  if (!stats) return null;

  const handlePendingClick = () => {
    navigate('/admin/students?status=pending');
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Admin Dashboard</h1>
        <p className="page-description">Overview of student registrations and review status</p>
      </div>

      <div className="card-grid">
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Total Registrations</span>
          </div>
          <div className="stat-card-value">{stats.total_registrations}</div>
        </div>

        <div className="stat-card" onClick={handlePendingClick}>
          <div className="stat-card-header">
            <span className="stat-card-title">Pending Review</span>
          </div>
          <div className="stat-card-value">{stats.pending_review}</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Verified Students</span>
          </div>
          <div className="stat-card-value">{stats.verified_students}</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Approved Students</span>
          </div>
          <div className="stat-card-value">{stats.approved_students}</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Rejected Students</span>
          </div>
          <div className="stat-card-value">{stats.rejected_students}</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Recent Registrations</span>
          </div>
          <div className="stat-card-value">{stats.recent_registrations}</div>
        </div>
      </div>
    </div>
  );
}