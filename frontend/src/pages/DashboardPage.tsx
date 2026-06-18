import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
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
  useEffect(() => {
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
        <p style={{ color: 'var(--danger)' }}>Error: {error}</p>
        <button className="btn btn-primary" onClick={loadStats}>Retry</button>
      </div>
    );
  }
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
        <div className="stat-card" onClick={() => navigate('/students?status=pending')}>
          <div className="stat-label">Pending Registrations</div>
          <div className="stat-value">{stats.pending_registrations}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students?status=verified')}>
          <div className="stat-label">Verified Students</div>
          <div className="stat-value">{stats.verified_students}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/profiles')}>
          <div className="stat-label">Total Profiles</div>
          <div className="stat-value">{stats.total_profiles}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/profiles?submission_status=draft')}>
          <div className="stat-label">Draft Profiles</div>
          <div className="stat-value">{stats.draft_profiles}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/profiles?submission_status=submitted')}>
          <div className="stat-label">Submitted Profiles</div>
          <div className="stat-value">{stats.submitted_profiles}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/profiles?submission_status=approved')}>
          <div className="stat-label">Approved Profiles</div>
          <div className="stat-value">{stats.approved_profiles}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/profiles?submission_status=rejected')}>
          <div className="stat-label">Rejected Profiles</div>
          <div className="stat-value">{stats.rejected_profiles}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/profiles')}>
          <div className="stat-label">Pending Documents</div>
          <div className="stat-value">{stats.pending_documents}</div>
        </div>
      </div>
    </div>
  );
}