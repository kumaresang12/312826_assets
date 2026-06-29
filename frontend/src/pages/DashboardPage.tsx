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
      <div style={{ textAlign: 'center', padding: '3rem' }}>
        <div className="loading-spinner" style={{ width: '32px', height: '32px' }}></div>
        <p style={{ marginTop: '1rem', color: 'var(--color-text-muted)' }}>Loading dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="card-body" style={{ color: 'var(--color-danger)' }}>
          Error loading dashboard: {error}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn-icon" onClick={loadStats} title="Refresh">
          🔄
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/registrations')}>
          <div className="stat-label">Total Registrations</div>
          <div className="stat-value">{stats?.total_registrations ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/registrations?status=pending')}>
          <div className="stat-label">Pending</div>
          <div className="stat-value pending">{stats?.pending_count ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/registrations?status=verified')}>
          <div className="stat-label">Verified</div>
          <div className="stat-value verified">{stats?.verified_count ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/registrations?status=rejected')}>
          <div className="stat-label">Rejected</div>
          <div className="stat-value rejected">{stats?.rejected_count ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Registrations Today</div>
          <div className="stat-value">{stats?.registrations_today ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">This Week</div>
          <div className="stat-value">{stats?.registrations_this_week ?? 0}</div>
        </div>
      </div>
    </div>
  );
}