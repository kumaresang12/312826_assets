import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';
export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  useEffect(() => {
    const loadStats = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);
  if (loading) {
    return (
      <div>
        <h1 style={{ marginBottom: '1.5rem' }}>Dashboard</h1>
        <div className="stats-grid">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="skeleton skeleton-card" />
          ))}
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="card">
        <p style={{ color: 'var(--danger)' }}>Error: {error}</p>
      </div>
    );
  }
  return (
    <div>
      <h1 style={{ marginBottom: '1.5rem' }}>Dashboard</h1>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-card-value">{stats?.total_users ?? 0}</div>
          <div className="stat-card-label">Total Users</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-card-value">{stats?.verified_users ?? 0}</div>
          <div className="stat-card-label">Verified Users</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students?status=complete')}>
          <div className="stat-card-value">{stats?.complete_profiles ?? 0}</div>
          <div className="stat-card-label">Complete Profiles</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students?status=pending')}>
          <div className="stat-card-value">{stats?.pending_profiles ?? 0}</div>
          <div className="stat-card-label">Pending Profiles</div>
        </div>
        {stats?.registrations_today !== undefined && (
          <div className="stat-card">
            <div className="stat-card-value">{stats.registrations_today}</div>
            <div className="stat-card-label">Registrations Today</div>
          </div>
        )}
        {stats?.registrations_this_week !== undefined && (
          <div className="stat-card">
            <div className="stat-card-value">{stats.registrations_this_week}</div>
            <div className="stat-card-label">Registrations This Week</div>
          </div>
        )}
      </div>
    </div>
  );
}